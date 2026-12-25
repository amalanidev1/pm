# Database

SQLite stores users, one JSON board per user, and chat messages. The board JSON follows the frontend `BoardData` shape, preserving card and column order while keeping MVP reads and writes simple. The unique `boards.user_id` constraint enforces one board per user. Foreign keys cascade when users are removed.

The schema proposal is in [SCHEMA.json](./SCHEMA.json). The database and demo board are created on backend startup. Docker stores the database in the `pm-data` named volume.

The MVP login is the fixed `user` / `password` account. Authentication sessions are signed cookies; `SESSION_SECRET` can be set to keep cookie signing stable across restarts. OpenRouter credentials remain backend-only.
