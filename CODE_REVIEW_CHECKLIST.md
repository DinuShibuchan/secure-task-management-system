# Code Review Checklist

## Correctness & Architecture
- [ ] Single Responsibility Principle: routes delegate to services; services delegate SQL to repositories.
- [ ] No duplicated logic (ID parsing, email/status validation, user sanitization, seed loops).
- [ ] No unused files, imports, variables, or dead code.
- [ ] Edge cases handled (empty strings, non-numeric IDs, missing fields, malformed JSON, `404` for missing resources).

## Security & Authorization
- [ ] Protected routes use `authenticate` middleware; admin routes use `authorize('admin')`.
- [ ] Ownership checks (`user.role === 'admin' || task.createdBy === user.id`) are enforced in backend services, not only in the Angular UI.
- [ ] Passwords hashed with `bcryptjs` (`config.bcryptRounds`); `password_hash` is never returned in API responses or logs.
- [ ] Production environment rejects missing/weak `JWT_SECRET`.

## Database & Transactions
- [ ] All SQL queries use bound parameters (`?`)—no string interpolation of user input.
- [ ] Multi-step or write operations use `withTransaction()` so failures roll back atomically.
- [ ] `PRAGMA foreign_keys = ON` and appropriate indexes exist.

## Frontend (Angular)
- [ ] All component HTTP subscriptions use `takeUntilDestroyed(this.destroyRef)`.
- [ ] Timers (`setTimeout`) are cleared on `DestroyRef.onDestroy` or `dismiss()`.
- [ ] `ng build` and `ng test` pass with zero TypeScript or template errors.
