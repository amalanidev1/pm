# API

All routes are served by FastAPI on the same origin as the static frontend.
Except for health and login, routes require the signed `pm_session` cookie.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status and whether OpenRouter is configured |
| `POST` | `/api/auth/login` | Sign in with `{"username":"user","password":"password"}` |
| `GET` | `/api/auth/me` | Return the signed-in user |
| `POST` | `/api/auth/logout` | Clear the session |
| `GET` | `/api/board` | Read the current user's board |
| `PUT` | `/api/board` | Replace the board using the `BoardData` JSON shape |
| `GET` | `/api/chat/history` | Read the most recent 20 chat messages |
| `POST` | `/api/chat` | Send `{"message":"..."}` for a board-aware assistant response |

Board updates validate card membership and preserve the fixed column IDs and
order. Chat responses contain `message` and `board`; `board` is either the
updated board or `null`. Invalid input returns `422`, unauthenticated requests
return `401`, and OpenRouter failures return an explicit `5xx` response.
