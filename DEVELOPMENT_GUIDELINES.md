# Development Guidelines

## Architecture & Separation of Concerns

### Backend (`src/`)
- **Routes (`src/routes/`)**: Thin HTTP transport layer only. Parse request params/body, call a service, and return the HTTP status code and JSON response. Never put SQL queries or business rules directly in routes.
- **Services (`src/services/`)**: Enforce business rules, authorization/ownership checks, and transaction boundaries (`withTransaction`).
- **Repositories (`src/repositories/`)**: Encapsulate parameterized SQL queries (`node:sqlite`) and row-to-DTO formatting (`sanitizeUser`, `formatTask`).
- **Validation & Utilities (`src/utils/`)**: Centralize shared validators (`validation.js`), structured redacting logger (`logger.js`), and `AppError` (`errors.js`).
- **Database (`src/db/`)**: Manage connections, pragmas (`foreign_keys`, `WAL`, `busy_timeout`), schema migrations (`schema.sql`), and `withTransaction`.

### Frontend (`frontend/src/app/`)
- **Standalone Components**: Keep templates focused on presentation; delegate API calls to `AuthService` and `ApiService`.
- **RxJS & Signals**: Always pipe component subscriptions with `takeUntilDestroyed(this.destroyRef)` and clear timers on destroy.
- **Guards & Interceptors**: Enforce UX navigation rules via `authGuard`, `guestGuard`, and `roleGuard`; attach tokens and handle `401`/`403` centrally in `authInterceptor`.

## Coding Standards
- Never duplicate validation, ID parsing, or sanitization logic—use shared helpers.
- Fail fast in production if `JWT_SECRET` is missing or shorter than 32 characters.
- Never log or return `password`, `password_hash`, or raw JWT secrets.
