# Fulldo

A deliberately small todo app (add, complete, delete) built the way a real production
project would be: a typed monorepo, shared validation, tests at every level, linting,
CI and Docker.

It is meant as a **learning project for frontend developers moving into fullstack**:
small enough to read in an evening, realistic enough to recognise at work.

## Tech stack

| Layer      | Technology                                                               |
| ---------- | ------------------------------------------------------------------------ |
| Frontend   | React 19, TypeScript, Vite, TanStack Query, CSS Modules                  |
| Backend    | Node.js 24+, Express 5, TypeScript (run natively by Node, no build step) |
| Database   | SQLite (via libSQL) + Drizzle ORM, SQL migrations with drizzle-kit       |
| Shared     | Zod schemas used by both frontend and backend                            |
| Testing    | Vitest, Supertest, React Testing Library, MSW, Playwright                |
| Quality    | ESLint, Prettier, `tsc --noEmit`, GitHub Actions                         |
| Deployment | Docker (API on Node, frontend on nginx), docker compose                  |

## Project structure

```
apps/
  api/          Express REST API              → see "Backend" below
  web/          React single-page app         → see "Frontend" below
packages/
  shared/       Zod schemas + TypeScript types used by both apps
e2e/            Playwright end-to-end tests
docs/           Architecture notes
```

This is an **npm workspaces** monorepo: one `npm install` at the root installs everything,
and `@fulldo/shared` is linked into both apps like any other package.

## Getting started

Requirements: Node.js 24 or newer (see `.nvmrc`).

```bash
npm install
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:3000/api/todos

The SQLite database is created automatically at `apps/api/local.db` and migrations are
applied on startup. Delete the file to start from scratch.

To change API settings, copy `.env.example` to `apps/api/.env`.

## Scripts

All scripts are run from the repository root.

| Command               | What it does                                       |
| --------------------- | -------------------------------------------------- |
| `npm run dev`         | Start API and web app with hot reload              |
| `npm test`            | Unit and integration tests (API + web)             |
| `npm run e2e`         | End-to-end tests in a real browser                 |
| `npm run lint`        | ESLint                                             |
| `npm run typecheck`   | TypeScript type checking in every workspace        |
| `npm run format`      | Format all files with Prettier                     |
| `npm run build`       | Production build of the web app                    |
| `npm run db:generate` | Create a SQL migration after editing the DB schema |

Before the first E2E run, download the browser once: `npx playwright install chromium`.

## API

All endpoints are under `/api` and speak JSON.

| Method   | Path         | Body                                          | Success        |
| -------- | ------------ | --------------------------------------------- | -------------- |
| `GET`    | `/health`    |                                               | `200 {status}` |
| `GET`    | `/todos`     |                                               | `200 Todo[]`   |
| `POST`   | `/todos`     | `{ "title": string }`                         | `201 Todo`     |
| `PATCH`  | `/todos/:id` | `{ "title"?: string, "completed"?: boolean }` | `200 Todo`     |
| `DELETE` | `/todos/:id` |                                               | `204`          |

```ts
type Todo = { id: number; title: string; completed: boolean; createdAt: string };
```

Every error has the same shape, so the frontend can handle it in one place:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [{ "path": "title", "message": "Title is required" }]
  }
}
```

| Status | When                                       |
| ------ | ------------------------------------------ |
| `400`  | Invalid body or id (Zod), malformed JSON   |
| `404`  | Todo or route does not exist               |
| `500`  | Unexpected error (details are only logged) |

Try it:

```bash
curl -X POST localhost:3000/api/todos -H 'Content-Type: application/json' -d '{"title":"Buy milk"}'
curl localhost:3000/api/todos
```

## Backend (`apps/api`)

```
src/
  index.ts                 Entry point: load config, open DB, start server, graceful shutdown
  app.ts                   createApp(): middleware + routes (no side effects → easy to test)
  config.ts                Environment variables validated with Zod
  errors.ts                Domain errors (NotFoundError)
  db/schema.ts             Table definitions (Drizzle)
  db/client.ts             createDb(): connect + run migrations
  todos/todos.router.ts    HTTP layer: validate request → call service → send response
  todos/todos.service.ts   Business logic and database queries
  middleware/error-handler.ts   Turns any thrown error into a JSON error response
drizzle/                   Generated SQL migrations (committed to git)
test/                      Vitest tests against an in-memory SQLite database
```

Things worth noticing if you come from the frontend:

- **Router vs service.** The router knows about HTTP (`req`, `res`, status codes), the
  service knows about data. This keeps business logic testable without HTTP.
- **Dependencies are passed in.** `createApp({ db, logger })` receives its database, so
  tests pass an in-memory one. No global singletons, no DI framework.
- **Errors are thrown, not returned.** Express 5 catches errors from async handlers and
  sends them to `errorHandler`, so handlers stay short.
- **No build step.** Node 24 runs `.ts` files directly by stripping types. That is why
  imports end with `.ts` and why the TypeScript config forbids non-erasable syntax
  (`enum`, parameter properties). Type checking is done separately by `tsc`.
- **Migrations.** The DB schema lives in `src/db/schema.ts`. After changing it, run
  `npm run db:generate`, review the new SQL file in `drizzle/` and commit it. It is applied
  automatically on the next start.

## Frontend (`apps/web`)

```
src/
  main.tsx                 Mounts React, creates the QueryClient
  App.tsx                  Page layout
  api/todos.ts             Typed fetch client, validates responses with Zod
  hooks/useTodos.ts        TanStack Query hooks (queries + mutations)
  components/              TodoForm, TodoList, TodoItem (+ tests next to each)
  test/                    Test setup, MSW fake backend, render helper
```

- **Server state lives in TanStack Query**, not in `useState`. Mutations invalidate the
  `["todos"]` query, which refetches the list. Toggling uses an optimistic update that is
  rolled back if the request fails.
- **The same Zod schema** validates the form here and the request body on the server.
- **No CORS.** The browser only talks to its own origin; Vite (in dev) and nginx (in
  production) forward `/api` to the API.

## Testing strategy

| Level      | Where                             | Tools                     | What it proves                          |
| ---------- | --------------------------------- | ------------------------- | --------------------------------------- |
| Service    | `apps/api/test/*.service.test.ts` | Vitest + in-memory SQLite | Business logic and queries              |
| API        | `apps/api/test/*.api.test.ts`     | Supertest                 | HTTP contract: status codes, validation |
| Components | `apps/web/src/**/*.test.tsx`      | Testing Library + MSW     | UI behaviour with a fake backend        |
| End-to-end | `e2e/tests`                       | Playwright                | The whole stack in a real browser       |

## Running with Docker

```bash
docker compose up --build
```

Open http://localhost:8080. Two containers run:

- `web` – nginx serving the built frontend and proxying `/api` to `api`
- `api` – Node running the API; the SQLite file is stored in the `todos-data` volume,
  so data survives restarts (`docker compose down -v` deletes it)

## Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request: format check, lint,
typecheck, unit/integration tests, build, E2E tests and Docker image builds.

## Further reading

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a step-by-step walk through what
happens when you click "Add".
