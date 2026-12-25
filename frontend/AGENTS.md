# Frontend

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- `@dnd-kit` for drag and drop
- Vitest and Testing Library for unit/component tests
- Playwright for end-to-end tests

## Structure

- `src/app/page.tsx` renders `KanbanBoard`.
- `src/app/layout.tsx` defines metadata and local display/body fonts.
- `src/app/globals.css` defines the Tailwind entry point and project color variables.
- `next.config.ts` enables static export; `npm run build` writes the site to `out/`.
- `src/components/KanbanBoard.tsx` owns board state and drag/drop behavior.
- `src/components/KanbanColumn.tsx` renders a column, card list, rename input, and add form.
- `src/components/KanbanCard.tsx` renders card content and delete behavior.
- `src/components/KanbanCardPreview.tsx` renders the drag overlay card.
- `src/components/NewCardForm.tsx` owns the inline add-card form state.
- `src/lib/kanban.ts` defines board types, initial data, card ID generation, and card movement.

## Current behavior

- The board has five fixed columns.
- Column titles are editable in place and saved to the backend.
- Cards can be added, edited, and deleted.
- Cards can be reordered within a column or moved between columns with `@dnd-kit`.
- Sign-in uses the MVP `user` / `password` account.
- Board state persists through the FastAPI API and is loaded after sign-in.
- The AI sidebar sends board-aware chat requests and applies returned board updates.
- Docker serves the exported frontend through FastAPI; development can still use `npm run dev`.

## Conventions

- Use existing TypeScript, React, and Tailwind patterns.
- Keep board data mutations in `KanbanBoard` or focused helpers in `src/lib/kanban.ts`.
- Use project color variables from `globals.css`; do not introduce a separate color system.
- Keep components focused and prefer existing test IDs and accessible labels.
- Preserve keyboard and accessible interaction support when changing drag/drop behavior.

## Tests

- Unit/component tests: `npm run test:unit`
- End-to-end tests: `npm run test:e2e`
- Combined tests: `npm run test:all`

Tests live in `src/**/*.test.tsx`, `src/**/*.test.ts`, and `tests/*.spec.ts`.
Set `E2E_BASE_URL` to run Playwright against an existing server instead of the local dev server.
