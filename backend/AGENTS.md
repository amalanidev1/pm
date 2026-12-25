# Backend

## Stack

- FastAPI
- Python 3.12
- `uv` for dependency management
- Uvicorn
- SQLite planned for later parts

## Structure

- `app/main.py` creates the FastAPI application, API routes, and static file mount.
- `app/database.py` initializes and accesses the SQLite database.
- `app/initial_board.json` seeds the first board for the MVP user.
- `static/` contains the direct-run fallback page; Docker replaces it with the Next.js static export.
- `test_main.py` contains FastAPI TestClient coverage.
- `pyproject.toml` declares runtime and development dependencies.

The API provides signed-cookie sign-in, board read/write, and OpenRouter chat.
The Docker Compose `pm-data` volume persists the SQLite database.

## Commands

Run dependencies and tests from `backend/`:

```sh
uv sync --dev
uv run pytest
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```