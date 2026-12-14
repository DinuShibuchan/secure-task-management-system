# Secure Task Management System

A full-stack **Authentication, Role-Based Access Control (RBAC), and Task Management** application built with **Node.js**, **Express**, **SQLite (`node:sqlite`)**, **bcryptjs**, **JSON Web Tokens (JWT)**, and an **Angular 21** standalone-component frontend.

---

## Key Features

- **Authentication & Security**:
  - User registration (`POST /api/auth/register`) with unique email enforcement and `bcryptjs` password hashing (no plain-text password storage).
  - Stateless JWT login (`POST /api/auth/login`) and profile verification (`GET /api/auth/me`).
  - `authenticate` middleware rejecting missing, malformed, invalid, or expired Bearer tokens with `401 Unauthorized`.
  - Structured logging with automatic redaction of sensitive fields (`password`, `password_hash`, `token`, `authorization`) and `helmet` security headers.
- **Role-Based Access Control (RBAC)**:
  - **Admin (`admin`)**: Full access to all tasks across all users plus `/api/admin/*` user management and system statistics endpoints.
  - **Employee / User (`user`)**: Can create tasks and view, update, or delete only their own tasks (`403 Forbidden` on other users' tasks or admin-only endpoints).
- **Database & Transaction Safety**:
  - SQLite with `PRAGMA foreign_keys = ON`, `WAL` journal mode, `busy_timeout`, constraints, and indexes.
  - Explicit `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` transaction wrapper (`withTransaction`) for all write and seeding operations.
- **Angular 21 Frontend (`frontend/`)**:
  - Standalone components, Reactive Forms, Signals, `takeUntilDestroyed` subscription cleanup, `authGuard` / `guestGuard` / `roleGuard`, and `authInterceptor` (`Authorization` header + `401`/`403` handling).
  - Responsive sidebar dashboard, Login, Registration, Task Management CRUD, Profile, Admin Panel, and `403` Unauthorized page.

---

## Project Structure

```
├── docs/
│   ├── API.md                         # REST API reference with request/response examples
│   └── postman_collection.json        # Importable Postman v2.1 collection
├── output/                            # 33 verification screenshots (UI, Terminal, Postman)
├── src/
│   ├── config/env.js                  # Environment & production secret validation
│   ├── db/
│   │   ├── database.js                # SQLite connection & withTransaction() helper
│   │   ├── migrate.js                 # Database migration script
│   │   ├── schema.sql                 # SQLite schema (users, tasks, indexes)
│   │   └── seed.js                    # Transactional seeding for default accounts
│   ├── middleware/
│   │   ├── auth.js                    # authenticate & authorize(...roles) middleware
│   │   └── errorHandler.js            # Centralized HTTP & SQLite error handler
│   ├── repositories/
│   │   ├── task.repository.js         # Parameterized task SQL queries & DTO mapping
│   │   └── user.repository.js         # Parameterized user SQL queries & sanitization
│   ├── routes/
│   │   ├── admin.routes.js            # Admin-only HTTP routes
│   │   ├── auth.routes.js             # Auth HTTP routes
│   │   └── task.routes.js             # Task CRUD HTTP routes
│   ├── services/
│   │   ├── admin.service.js           # Admin business logic & stats aggregation
│   │   ├── auth.service.js            # Registration, login, JWT issuance
│   │   └── task.service.js            # Task CRUD, ownership checks & transactions
│   ├── utils/
│   │   ├── errors.js                  # Custom AppError class
│   │   ├── logger.js                  # Structured redacting logger
│   │   └── validation.js              # Shared input & ID validators
│   ├── app.js                         # Express app configuration
│   └── server.js                      # HTTP server entry point
├── tests/
│   ├── api.test.js                    # 11 assessment API & RBAC scenarios
│   └── unit-and-integration.test.js   # Unit, transaction rollback, & edge-case tests
├── frontend/                          # Angular 21 application (see frontend/README.md)
├── AI_CODE_VALIDATION.md              # AI-generated code validation workflow
├── CODE_REVIEW_CHECKLIST.md           # Engineering code review checklist
├── DEVELOPMENT_GUIDELINES.md          # Architecture & coding standards
├── TESTING_GUIDELINES.md              # Test pyramid & execution guide
├── .env.example
└── package.json
```

---

## Setup & Installation

### Prerequisites
- **Node.js** v22+ (uses built-in `node:sqlite` and `node:test`)
- **npm** v10+

### 1. Backend Setup
```bash
npm install
cp .env.example .env
npm run migrate
npm run seed
npm start
```
The backend API runs at `http://localhost:3000`.

### 2. Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```
The Angular application runs at `http://localhost:4200` (see [frontend/README.md](frontend/README.md) for route and guard details).

### Seeded Accounts (`npm run seed`)
| Role | Name | Email | Password |
|---|---|---|---|
| `admin` | System Admin | `admin@taskmanager.local` | `Admin@12345` |
| `user` | Default Employee | `employee@taskmanager.local` | `Employee@12345` |
| `user` | David | `david@taskmanager.local` | `David@12345` |

---

## Running Tests

- **Backend Unit, Integration & API Tests (20 tests)**:
  ```bash
  npm test
  ```
- **Frontend Unit Tests (9 tests) & Production Build**:
  ```bash
  cd frontend
  npx ng test --watch=false
  npm run build
  ```

---

## Documentation

- **API Reference**: [docs/API.md](docs/API.md)
- **Postman Collection**: [docs/postman_collection.json](docs/postman_collection.json)
- **Frontend Guide**: [frontend/README.md](frontend/README.md)
- **Engineering & QA**: [DEVELOPMENT_GUIDELINES.md](DEVELOPMENT_GUIDELINES.md), [CODE_REVIEW_CHECKLIST.md](CODE_REVIEW_CHECKLIST.md), [TESTING_GUIDELINES.md](TESTING_GUIDELINES.md), [AI_CODE_VALIDATION.md](AI_CODE_VALIDATION.md)

---

## Output Screenshots (`output/`)

All **33** verification screenshots demonstrating the Angular UI, terminal/database checks, and Postman API scenarios are stored in [`output/`](output/):

### 1. Angular Frontend UI (`01`–`09`)
| File | Description |
|---|---|
| [01-login-error.png](output/01-login-error.png) | Login page displaying invalid credentials error |
| [02-register-success.png](output/02-register-success.png) | Registration page with successful user creation |
| [03-employee-dashboard.png](output/03-employee-dashboard.png) | Employee (`user` role) dashboard & permitted actions |
| [04-employee-tasks.png](output/04-employee-tasks.png) | Employee task creation and scoped task list |
| [05-profile.png](output/05-profile.png) | Authenticated user profile from `GET /api/auth/me` |
| [06-unauthorized-403.png](output/06-unauthorized-403.png) | `403 Access Denied` page when an employee accesses `/admin` |
| [07-admin-dashboard.png](output/07-admin-dashboard.png) | Admin dashboard with system-wide overview |
| [08-admin-panel.png](output/08-admin-panel.png) | Admin Panel listing registered users and stats |
| [09-admin-tasks.png](output/09-admin-tasks.png) | Admin Tasks view across all users |

### 2. Terminal & Database Verification (`10`–`16`)
| File | Description |
|---|---|
| [10-terminal-backend-tests-20-passed.png](output/10-terminal-backend-tests-20-passed.png) | Backend test suite (`npm test` — 20/20 passed) |
| [11-terminal-frontend-tests-9-passed.png](output/11-terminal-frontend-tests-9-passed.png) | Frontend unit tests (`ng test` — 9/9 passed) |
| [12-terminal-db-hashed-passwords.png](output/12-terminal-db-hashed-passwords.png) | SQLite `users` table showing bcrypt `$2a$10$...` hashes |
| [13-terminal-api-unauthorized-401.png](output/13-terminal-api-unauthorized-401.png) | Protected endpoint without token (`401 Unauthorized`) |
| [14-terminal-api-login-and-profile.png](output/14-terminal-api-login-and-profile.png) | Employee login and `GET /api/auth/me` verification |
| [15-terminal-api-create-and-list-tasks.png](output/15-terminal-api-create-and-list-tasks.png) | Creating and listing tasks via PowerShell |
| [16-terminal-api-admin-forbidden-403.png](output/16-terminal-api-admin-forbidden-403.png) | Employee accessing `/api/admin/users` (`403 Forbidden`) |

### 3. Postman API Scenarios (`17`–`33`)
| File | Description |
|---|---|
| [17-postman-register-user-201.png](output/17-postman-register-user-201.png) | `POST /api/auth/register` (`201 Created`) |
| [18-postman-register-duplicate-email-400.png](output/18-postman-register-duplicate-email-400.png) | Duplicate email registration (`400 Bad Request`) |
| [19-postman-login-user-200.png](output/19-postman-login-user-200.png) | User login with valid credentials (`200 OK`) |
| [20-postman-login-invalid-password-401.png](output/20-postman-login-invalid-password-401.png) | Login with invalid password (`401 Unauthorized`) |
| [21-postman-login-admin-200.png](output/21-postman-login-admin-200.png) | Admin login (`200 OK`) |
| [22-postman-tasks-no-token-401.png](output/22-postman-tasks-no-token-401.png) | `GET /api/tasks` without token (`401 Unauthorized`) |
| [23-postman-tasks-invalid-token-401.png](output/23-postman-tasks-invalid-token-401.png) | `GET /api/tasks` with invalid token (`401 Unauthorized`) |
| [24-postman-create-task-201.png](output/24-postman-create-task-201.png) | `POST /api/tasks` (`201 Created`) |
| [25-postman-get-own-tasks-200.png](output/25-postman-get-own-tasks-200.png) | `GET /api/tasks` for logged-in user (`200 OK`) |
| [26-postman-get-task-by-id-200.png](output/26-postman-get-task-by-id-200.png) | `GET /api/tasks/:id` (`200 OK`) |
| [27-postman-update-task-200.png](output/27-postman-update-task-200.png) | `PUT /api/tasks/:id` (`200 OK`) |
| [28-postman-delete-task-200.png](output/28-postman-delete-task-200.png) | `DELETE /api/tasks/:id` (`200 OK`) |
| [29-postman-admin-route-as-user-403.png](output/29-postman-admin-route-as-user-403.png) | Normal user calling `/api/admin/users` (`403 Forbidden`) |
| [30-postman-admin-all-tasks-200.png](output/30-postman-admin-all-tasks-200.png) | Admin viewing all users' tasks (`200 OK`) |
| [31-postman-admin-all-users-200.png](output/31-postman-admin-all-users-200.png) | Admin listing all users (`200 OK`) |
| [32-postman-admin-stats-200.png](output/32-postman-admin-stats-200.png) | Admin system statistics (`200 OK`) |
| [33-postman-update-other-user-task-403.jpg](output/33-postman-update-other-user-task-403.jpg) | Normal user attempting to update another user's task (`403 Forbidden`) |
