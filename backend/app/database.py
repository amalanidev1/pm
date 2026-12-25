import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path

DATABASE_PATH = Path(os.getenv("DATABASE_PATH", Path(__file__).resolve().parents[1] / "data" / "pm.sqlite3"))
INITIAL_BOARD_PATH = Path(__file__).with_name("initial_board.json")


def connect() -> sqlite3.Connection:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    initial_board = json.loads(INITIAL_BOARD_PATH.read_text(encoding="utf-8"))
    with closing(connect()) as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                username TEXT NOT NULL UNIQUE
            );
            CREATE TABLE IF NOT EXISTS boards (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                data TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS chat_messages_user_id_id
                ON chat_messages(user_id, id);
            """
        )
        connection.execute(
            "INSERT OR IGNORE INTO users (username) VALUES (?)", ("user",)
        )
        connection.execute(
            """
            INSERT OR IGNORE INTO boards (user_id, data)
            SELECT id, ? FROM users WHERE username = ?
            """,
            (json.dumps(initial_board), "user"),
        )
        connection.commit()


def get_board(username: str) -> dict:
    with closing(connect()) as connection:
        row = connection.execute(
            """
            SELECT boards.data
            FROM boards JOIN users ON users.id = boards.user_id
            WHERE users.username = ?
            """,
            (username,),
        ).fetchone()
    if row is None:
        raise LookupError("Board not found")
    return json.loads(row["data"])


def save_board(username: str, board: dict) -> None:
    with closing(connect()) as connection:
        cursor = connection.execute(
            """
            UPDATE boards SET data = ?
            WHERE user_id = (SELECT id FROM users WHERE username = ?)
            """,
            (json.dumps(board), username),
        )
        connection.commit()
    if cursor.rowcount != 1:
        raise LookupError("Board not found")


def add_chat_message(username: str, role: str, content: str) -> None:
    with closing(connect()) as connection:
        connection.execute(
            """
            INSERT INTO chat_messages (user_id, role, content)
            SELECT id, ?, ? FROM users WHERE username = ?
            """,
            (role, content, username),
        )
        connection.commit()


def get_chat_history(username: str, limit: int = 20) -> list[dict[str, str]]:
    with closing(connect()) as connection:
        rows = connection.execute(
            """
            SELECT chat_messages.role, chat_messages.content
            FROM chat_messages JOIN users ON users.id = chat_messages.user_id
            WHERE users.username = ?
            ORDER BY chat_messages.id DESC LIMIT ?
            """,
            (username, limit),
        ).fetchall()
    return [
        {"role": row["role"], "content": row["content"]}
        for row in reversed(rows)
    ]
