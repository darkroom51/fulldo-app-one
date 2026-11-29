# Architecture

## Big picture

```
 Browser                       Dev: Vite :5173 / Prod: nginx :8080          Node :3000            SQLite
┌──────────────┐  /index.html  ┌───────────────────────────┐
│ React app    │ ◄──────────── │ static files              │
│              │               │                           │   /api/*    ┌──────────────┐  SQL  ┌──────────┐
│ TanStack     │ ── /api/* ──► │ proxy ────────────────────┼───────────► │ Express API  │ ────► │ todos.db │
│ Query cache  │ ◄──── JSON ── │                           │ ◄────────── │              │ ◄──── │          │
└──────────────┘               └───────────────────────────┘             └──────────────┘       └──────────┘
        ▲                                                                        ▲
        └──────────────── @fulldo/shared (Zod schemas + types) ──────────────────┘
```

The browser never talks to Express directly. Both in development and production a proxy
sits in front of it, so frontend and API share one origin and no CORS setup is needed.

## Following a request: "Add a todo"

1. **`TodoForm.tsx`** – the user submits the form. The title is validated with
   `CreateTodoSchema` from `@fulldo/shared`. If it is invalid, an error is shown and
   nothing is sent.
2. **`hooks/useTodos.ts` → `useCreateTodo()`** – calls `createTodo.mutate({ title })`.
3. **`api/todos.ts` → `todosApi.create()`** – sends `POST /api/todos` with a JSON body.
4. **Vite dev server / nginx** – forwards the request to `http://localhost:3000`.
5. **`app.ts`** – middleware runs in order: `helmet` sets security headers, `pino-http`
   logs the request, `express.json()` parses the body into `req.body`.
6. **`todos/todos.router.ts`** – `CreateTodoSchema.parse(req.body)` validates the input
   _again_ (never trust the client). Invalid input throws a `ZodError`.
7. **`todos/todos.service.ts` → `create()`** – runs
   `INSERT INTO todos (title, created_at) VALUES (?, ?) RETURNING *` through Drizzle and
   converts the row into a `Todo` (dates become ISO strings).
8. **Router** – responds with `201 Created` and the new todo as JSON.
9. **`api/todos.ts`** – validates the response with `TodoSchema`.
10. **`useCreateTodo()` → `onSuccess`** – invalidates the `["todos"]` query, so
    TanStack Query refetches `GET /api/todos` and every component using `useTodos()`
    re-renders with the new list.

If anything throws in steps 5–7, Express passes the error to
**`middleware/error-handler.ts`**, which maps it to a status code (`ZodError` → 400,
`NotFoundError` → 404, anything else → 500) and a JSON body
`{ "error": { "message": ... } }`. The frontend turns that into an `ApiError` and shows
the message.

## Toggling a todo (optimistic update)

`useToggleTodo()` updates the cached list **before** the server answers, so the checkbox
reacts instantly:

1. `onMutate` – cancel in-flight refetches, remember the current list, write the toggled
   version into the cache.
2. The `PATCH /api/todos/:id` request runs.
3. `onError` – if it failed, put the remembered list back.
4. `onSettled` – refetch either way, so the cache matches the server.

## Why these choices

| Decision                        | Reason                                                                    |
| ------------------------------- | ------------------------------------------------------------------------- |
| npm workspaces                  | Monorepo with zero extra tooling                                          |
| Shared Zod schemas              | One definition of "a valid todo" for both sides; types are inferred       |
| Express 5                       | The most common Node framework; v5 handles async errors natively          |
| Router + service, no repository | Enough separation to test logic without HTTP, few files to follow         |
| Drizzle ORM                     | Schema in TypeScript, queries read like SQL, typed results                |
| SQLite (libSQL client)          | A single file, no server to run; `:memory:` makes tests fast and isolated |
| TanStack Query                  | The standard way to handle server state in React (cache, refetch, retry)  |
| Node runs TypeScript natively   | No build step or extra runner for the API; `tsc` only checks types        |
| nginx in front of the frontend  | Typical production setup: static files + reverse proxy in one place       |

## Where to go next

Ideas for extending the project while learning:

- Edit a todo's title inline (the `PATCH` endpoint already supports it).
- Add a "clear completed" endpoint and button – practice a new route, service method and tests.
- Add a `priority` column – practice a schema change and a migration.
- Switch to PostgreSQL – Drizzle supports it; only `db/` and the Docker setup change.
- Add authentication – sessions or JWT, plus a `users` table and a foreign key.
