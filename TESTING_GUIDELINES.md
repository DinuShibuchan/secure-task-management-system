# Testing Guidelines

## Test Pyramid

### 1. Backend Unit Tests (`tests/unit-and-integration.test.js`)
- Test pure validation helpers (`parsePositiveIntId`, `validateNonEmptyString`, `validateEmail`, `validateTaskStatus`, `validateRole`).
- Test `logger.redact` to ensure sensitive keys (`password`, `password_hash`, `token`) are masked.

### 2. Backend Integration & API Tests (`tests/api.test.js`, `tests/unit-and-integration.test.js`)
- Test `withTransaction` commit and rollback behavior using an in-memory SQLite database (`:memory:`).
- Test all 11 authentication, authorization, and RBAC scenarios end-to-end via `supertest`.
- Test edge cases: malformed JSON (`400`), invalid status filters (`400`), empty update payloads (`400`), invalid IDs (`400`), missing resources (`404`).

### 3. Frontend Unit Tests (`frontend/src/app/**/*.spec.ts`)
- Test `AuthService` (login persistence, token expiration detection, logout) with `HttpTestingController`.
- Test `authGuard`, `guestGuard`, `roleGuard`, and `authInterceptor` (`401` session clear + `403` error handling).

## Running All Tests
- **Backend**: `npm test` (from project root)
- **Frontend**: `cd frontend && npx ng test --watch=false`
- **Frontend Build**: `cd frontend && npm run build`
