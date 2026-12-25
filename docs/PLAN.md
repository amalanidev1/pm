# Project Plan

Execution note: Parts 4–10 were implemented with the user's direction to skip
writing tests. The test checklists below remain as future verification guidance.

## Delivery order

1. Planning
2. Docker and backend scaffolding
3. Static frontend delivery
4. Sign-in experience
5. Database modeling
6. Kanban API
7. Frontend persistence
8. OpenRouter connectivity
9. Board-aware structured AI responses
10. AI chat sidebar

## Part 1: Plan

- [x] Review project requirements and existing demo.
- [x] Document the current frontend structure and conventions in `frontend/AGENTS.md`.
- [x] Expand this plan with implementation steps, tests, and success criteria.
- [x] Obtain user approval before implementation begins.

Success criteria:
- The plan covers every delivery part in execution order.
- Each part has a checklist, test strategy, and measurable outcome.
- Existing frontend behavior and conventions are documented.

## Part 2: Docker and backend scaffolding

- [x] Add a FastAPI application under `backend/`.
- [x] Configure `uv` and Python dependencies.
- [x] Add a multi-stage Docker build that packages the backend and static scaffold.
- [x] Add a health/API endpoint for the scaffold.
- [x] Add start and stop scripts for macOS, Linux, and Windows.
- [x] Configure local environment loading for `OPENROUTER_API_KEY`.
- [x] Serve an example static page at `/` and verify container startup.

Tests:
- Start and stop the container using each script that can be exercised locally.
- Call the health/API endpoint and confirm JSON output.
- Confirm `/` returns the static scaffold.

Success criteria:
- The application starts locally through Docker.
- The container serves both `/` and an API route.
- Start and stop scripts operate without manual environment setup.

## Part 3: Add in frontend

- [x] Configure Next.js static export.
- [x] Serve the exported frontend through FastAPI at `/`.
- [x] Confirm the existing five-column Kanban demo loads.
- [x] Run existing unit and end-to-end tests against the container where practical.
- [x] Add or update tests for static-export delivery and all demo interactions.

Tests:
- Vitest unit tests.
- Playwright integration tests for load, rename, add, delete, and drag behavior.
- Docker HTTP checks for `/` and static assets.

Success criteria:
- The demo board is displayed at `/` from the Docker container.
- Existing card and column interactions work unchanged.
- Static assets load without Next.js server dependencies.

## Part 4: Fake user sign-in

- [x] Add sign-in state to the frontend.
- [x] Add a sign-in screen with the dummy credentials `user` / `password`.
- [x] Gate board rendering until sign-in succeeds.
- [x] Add logout behavior.
- [x] Choose a signed-cookie session mechanism for local MVP delivery.

Tests:
- Unit tests for valid credentials, invalid credentials, and logout.
- End-to-end tests for first-load sign-in, board access, and logout.
- Verify direct board routes or refreshes behave according to sign-in state.

Success criteria:
- Unauthenticated visits cannot see the board.
- Valid credentials access the board.
- Invalid credentials show an explicit error.
- Logout returns the user to sign-in.

## Part 5: Database modeling

- [x] Propose a SQLite schema for users, boards, board JSON, and chat history.
- [x] Save the proposed schema in JSON in `docs/`.
- [x] Document primary keys, foreign keys, indexes, ordering, and board constraints.
- [x] Account for multiple users while enforcing one board per user in the MVP.
- [x] Obtain user sign-off through approval of the full implementation plan.

Tests:
- Schema review against all MVP entities and operations.
- Add executable schema validation tests only if implementation introduces model code.

Success criteria:
- The schema supports all planned board operations and future multiple-user data.
- Relationships and ordering rules are explicit.
- The user approves the proposed schema.

## Part 6: Backend Kanban API

- [x] Create the SQLite database and tables if they do not exist.
- [x] Implement per-user board read and update operations.
- [x] Support card create, edit, delete, move, and column rename through board updates.
- [x] Validate request bodies and return clear API errors.
- [x] Seed the one demo board for the MVP user when needed.
- [x] Document the database and API behavior in `docs/`.

Tests:
- FastAPI unit and integration tests for every route.
- Tests for missing/invalid users and invalid board mutations.
- Tests for database creation and persistence across backend restarts.
- Tests for card and column ordering.

Success criteria:
- A signed-in MVP user can read and change their single board through the API.
- Database state persists after process restart.
- Invalid operations do not partially corrupt board state.

## Part 7: Frontend and backend integration

- [x] Replace local-only board state with API reads and mutations.
- [x] Add loading and API error states to the board.
- [x] Keep drag, rename, add, edit, and delete behavior responsive.
- [x] Refresh or reconcile board state after successful mutations.

Tests:
- Frontend unit tests with mocked API responses.
- Playwright tests against FastAPI and SQLite.
- Persistence tests across browser refresh and backend restart.
- Verify no board mutation is lost when an API call fails.

Success criteria:
- Board state persists across refreshes and restarts.
- Every existing board interaction updates the backend.
- Loading and failure states are visible and do not falsely claim success.

## Part 8: OpenRouter connectivity

- [x] Add an OpenRouter client to the backend.
- [x] Use `openrouter/free` and the root `.env` API key.
- [x] Add a backend chat endpoint for controlled prompts.
- [x] Keep API keys out of frontend code and logs.

Tests:
- Unit tests with a mocked OpenRouter HTTP response.
- Integration test using a prompt equivalent to `2+2` when credentials and network are available.
- Error tests for missing credentials and provider failures.

Success criteria:
- The backend receives a known response through OpenRouter.
- Credentials remain server-side.
- Provider failures produce explicit backend errors.

## Part 9: Board-aware structured AI responses

- [x] Build each chat request from the current board JSON, user question, and conversation history.
- [x] Request a structured response containing an assistant message and optional board update.
- [x] Validate updates before saving them.
- [x] Limit AI updates to board/card changes while preserving fixed columns.
- [x] Persist conversation history for the MVP user.

Tests:
- Unit tests for prompt construction and structured-output parsing.
- Mocked tests for response-only answers and each supported board mutation.
- Tests for invalid updates and partial/mixed-operation failures.
- End-to-end test that a chat instruction changes board state.

Success criteria:
- The AI receives current board state and conversation context.
- Its response has a user-visible message and, when requested, a valid board update.
- Invalid or unsupported updates do not corrupt the board.

## Part 10: AI chat sidebar

- [x] Add a responsive chat sidebar to the board UI.
- [x] Show loading and failed message states.
- [x] Send the user's question to the board-aware backend endpoint.
- [x] Render assistant responses and refresh the board if it includes an update.
- [x] Preserve the visual hierarchy and project color palette.

Tests:
- Frontend unit tests for message rendering and loading/error states.
- End-to-end tests for chat send, response, and board refresh.
- Responsive viewport checks for the sidebar.
- Verify AI updates use the same persistence path as manual board edits.

Success criteria:
- Users can complete a chat request while viewing the board.
- Board changes returned by the AI appear automatically after success.
- The sidebar is usable on desktop and responsive layouts.
