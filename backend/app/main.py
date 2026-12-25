import json
import os
import secrets
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field, ValidationError, model_validator
from starlette.middleware.sessions import SessionMiddleware
from starlette.staticfiles import StaticFiles

from . import database

MODEL = "openrouter/free"
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
USERNAME = "user"
PASSWORD = "password"


class LoginRequest(BaseModel):
    username: str
    password: str


class Card(BaseModel):
    id: str
    title: str = Field(min_length=1)
    details: str


class Column(BaseModel):
    id: str
    title: str
    cardIds: list[str]


class BoardData(BaseModel):
    columns: list[Column]
    cards: dict[str, Card]

    @model_validator(mode="after")
    def validate_card_membership(self):
        column_ids = [column.id for column in self.columns]
        card_ids = [
            card_id
            for column in self.columns
            for card_id in column.cardIds
        ]
        if len(column_ids) != len(set(column_ids)):
            raise ValueError("Column ids must be unique")
        if len(card_ids) != len(set(card_ids)):
            raise ValueError("A card can belong to only one column")
        if set(card_ids) != set(self.cards):
            raise ValueError("Each card must belong to one column")
        if any(card_id != card.id for card_id, card in self.cards.items()):
            raise ValueError("Card ids must match their map keys")
        return self


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class AIResponse(BaseModel):
    message: str
    board_update: BoardData | None


@asynccontextmanager
async def lifespan(_: FastAPI):
    database.initialize_database()
    yield


app = FastAPI(title="Project Management API", lifespan=lifespan)
app.add_middleware(
    SessionMiddleware,
    secret_key=os.getenv("SESSION_SECRET") or secrets.token_urlsafe(32),
    session_cookie="pm_session",
    same_site="lax",
    https_only=False,
)


def authenticated_username(request: Request) -> str:
    username = request.session.get("username")
    if username != USERNAME:
        raise HTTPException(status_code=401, detail="Sign-in required")
    return username


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "openrouter_configured": bool(os.getenv("OPENROUTER_API_KEY")),
    }


@app.post("/api/auth/login")
def login(payload: LoginRequest, request: Request):
    if payload.username != USERNAME or payload.password != PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    request.session["username"] = USERNAME
    return {"username": USERNAME}


@app.get("/api/auth/me")
def current_user(request: Request):
    return {"username": authenticated_username(request)}


@app.post("/api/auth/logout")
def logout(request: Request):
    request.session.clear()
    return {"status": "ok"}


@app.get("/api/board")
def read_board(request: Request):
    username = authenticated_username(request)
    try:
        return database.get_board(username)
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@app.put("/api/board")
def update_board(payload: BoardData, request: Request):
    username = authenticated_username(request)
    board = payload.model_dump(by_alias=True)
    try:
        current_board = database.get_board(username)
        if [column["id"] for column in board["columns"]] != [
            column["id"] for column in current_board["columns"]
        ]:
            raise HTTPException(
                status_code=422,
                detail="Column ids and order are fixed; only titles can change",
            )
        database.save_board(username, board)
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    return board


@app.get("/api/chat/history")
def chat_history(request: Request):
    username = authenticated_username(request)
    return database.get_chat_history(username)


def response_schema() -> dict:
    card = {
        "type": "object",
        "properties": {
            "id": {"type": "string"},
            "title": {"type": "string"},
            "details": {"type": "string"},
        },
        "required": ["id", "title", "details"],
        "additionalProperties": False,
    }
    column = {
        "type": "object",
        "properties": {
            "id": {"type": "string"},
            "title": {"type": "string"},
            "cardIds": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["id", "title", "cardIds"],
        "additionalProperties": False,
    }
    board = {
        "type": "object",
        "properties": {
            "columns": {"type": "array", "items": column},
            "cards": {"type": "object", "additionalProperties": card},
        },
        "required": ["columns", "cards"],
        "additionalProperties": False,
    }
    return {
        "type": "object",
        "properties": {
            "message": {"type": "string"},
            "board_update": {"anyOf": [board, {"type": "null"}]},
        },
        "required": ["message", "board_update"],
        "additionalProperties": False,
    }


@app.post("/api/chat")
async def chat(payload: ChatRequest, request: Request):
    username = authenticated_username(request)
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise HTTPException(status_code=503, detail="OpenRouter is not configured")

    board = database.get_board(username)
    database.add_chat_message(username, "user", payload.message)
    messages = [
        {
            "role": "system",
            "content": (
                "You are the assistant for a project management Kanban board. "
                "Answer the user's question using the current board and conversation. "
                "Only change the board when the user asks you to. Return the complete "
                "updated board in board_update, or null when no change is needed. "
                "Preserve all unaffected cards and columns. The current board is: "
                f"{json.dumps(board)}"
            ),
        },
        *database.get_chat_history(username),
    ]
    body = {
        "model": MODEL,
        "messages": messages,
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": "kanban_chat_response",
                "strict": True,
                "schema": response_schema(),
            },
        },
    }
    try:
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(
                OPENROUTER_URL,
                headers={"Authorization": f"Bearer {api_key}"},
                json=body,
            )
            response.raise_for_status()
    except httpx.TimeoutException as error:
        raise HTTPException(status_code=504, detail="OpenRouter timed out") from error
    except httpx.HTTPError as error:
        raise HTTPException(status_code=502, detail="OpenRouter request failed") from error

    try:
        content = response.json()["choices"][0]["message"]["content"]
        result = AIResponse.model_validate_json(content)
    except (
        KeyError,
        IndexError,
        TypeError,
        json.JSONDecodeError,
        ValidationError,
    ) as error:
        raise HTTPException(
            status_code=502, detail="OpenRouter returned an invalid response"
        ) from error

    updated_board = (
        result.board_update.model_dump(by_alias=True)
        if result.board_update is not None
        else None
    )
    if updated_board is not None:
        if [column["id"] for column in updated_board["columns"]] != [
            column["id"] for column in board["columns"]
        ]:
            raise HTTPException(
                status_code=502,
                detail="OpenRouter cannot change the board's fixed columns",
            )
        database.save_board(username, updated_board)

    database.add_chat_message(username, "assistant", result.message)
    return {"message": result.message, "board": updated_board}


static_directory = Path(__file__).resolve().parent.parent / "static"
app.mount("/", StaticFiles(directory=static_directory, html=True), name="static")
