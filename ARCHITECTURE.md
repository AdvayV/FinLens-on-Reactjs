# FinLens architecture

## Design

FinLens uses a modular monolith: one frontend and one API deployment, with explicit internal feature boundaries. This is simpler to operate than microservices while retaining a clean path to extract a feature later if usage requires it.

```text
Browser
  -> React application shell
     -> lazy-loaded feature pages
     -> service clients
  -> Express API
     -> route: HTTP method and middleware composition
     -> controller: HTTP request/response mapping
     -> schema: untrusted-input validation
     -> service: business logic and authorization scope
     -> Mongoose model: persistence rules
  -> MongoDB / Gemini API
```

## Backend

`webpfinlens/backend/app.cjs` creates the Express application without opening a network port, which keeps it testable. `server.cjs` is the process bootstrap responsible for database connection, listening, and graceful shutdown.

Feature code lives under `backend/modules/<feature>`:

- `*.routes.cjs` composes middleware and handlers.
- `*.controller.cjs` translates HTTP requests and responses.
- `*.service.cjs` owns use cases and database access.
- `*.schema.cjs` validates the API boundary with Zod.

Cross-cutting behaviour lives in `config`, `middleware`, and `lib`. Errors use one JSON shape, configuration fails fast, and no route may query user-owned records without `userId` in its filter.

## Frontend

`src/App.jsx` is the application shell. Page routes use `React.lazy` and `Suspense`, so large Chart.js and D3 feature bundles load on demand. `ErrorBoundary` isolates unexpected rendering failures. The Axios client centralizes API URL, credentials, timeouts, and expired-session handling.

Authentication state is restored through `/api/auth/me`; tokens are never exposed to browser JavaScript or persisted in local storage.

## API conventions

- Base path: `/api`
- Authentication: HTTP-only `finlens_session` cookie
- Validation failures: `400` with `code: VALIDATION_ERROR`
- Authentication failures: `401`
- Missing owned resources: `404`
- Conflicts: `409`
- Unexpected failures: sanitized `500` responses
- Health: `/api/health/live` and `/api/health/ready`

## Adding a feature

1. Add a directory under `backend/modules`.
2. Define the Zod request schemas and persistence model constraints.
3. Put business logic in a service and keep its controller thin.
4. Register the router in `backend/app.cjs`.
5. Add a frontend service function and lazy-loaded route/page where appropriate.
6. Add tests for validation and business rules, then run `npm run check`.

## Production follow-ups

- Run behind HTTPS and a trusted reverse proxy.
- Replace the in-memory rate limiter with a shared Redis-backed limiter when running multiple API instances.
- Add structured logging and request correlation in the hosting platform.
- Add integration tests against an isolated MongoDB test database.
- Add CI to run `npm ci` and `npm run check` on pull requests.
