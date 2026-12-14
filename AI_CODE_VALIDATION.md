# AI-Generated Code Validation Process

When using AI-assisted coding tools on this repository, every generated or modified file must pass the following validation steps before acceptance:

1. **Requirement Alignment**: Verify the change matches the actual backend/frontend contract (endpoints, status codes, DTO fields, and roles).
2. **Dependency Hygiene**: Confirm no unnecessary third-party packages were added when built-in APIs (`node:sqlite`, `node:test`, Angular `takeUntilDestroyed`) suffice.
3. **No Duplication**: Check that validation, error handling, and data mapping reuse existing helpers (`src/utils/validation.js`, `userRepository.sanitizeUser`, `extractApiErrorMessage`).
4. **Database & Transaction Safety**: Verify all SQL uses parameterized queries and write operations use `withTransaction()` with proper rollback on failure.
5. **Security & Secrets**: Scan for hardcoded secrets, missing `authenticate`/`authorize` middleware, or leaked `password_hash` fields.
6. **Hallucination Check**: Confirm all imported symbols, Angular APIs, and Node.js APIs exist in the installed versions (Node 22.19, Angular 21.2).
7. **Automated Verification**:
   - Run `npm test` (backend unit, integration, and API tests).
   - Run `cd frontend && npx ng test --watch=false` (frontend unit tests).
   - Run `cd frontend && npm run build` (TypeScript + Angular template compilation).
8. **Manual Diff Review**: Inspect the final diff for edge cases, memory leaks (unsubscribed observables / dangling timers), and clarity.
