# Secure Task Management — Angular Frontend

A modern, responsive Angular frontend (Angular 21 Standalone Components, Signals, Reactive Forms, Route Guards, and Functional HTTP Interceptors) integrated with the **Secure Task Management API** backend.

---

## Prerequisites

- **Node.js** v22+
- **npm** v10+
- Running backend API on `http://localhost:3000` (see root [README.md](../README.md))

---

## Setup & Installation

```bash
cd frontend
npm install --legacy-peer-deps
```

### Backend Connection Configuration
Configured via Angular environment files:
- Development: [src/environments/environment.development.ts](src/environments/environment.development.ts) (`apiUrl: 'http://localhost:3000/api'`)
- Production: [src/environments/environment.ts](src/environments/environment.ts) (`apiUrl: 'http://localhost:3000/api'`)

---

## Running the Application

1. **Start the Backend API** (from the repository root):
   ```bash
   npm run migrate
   npm run seed
   npm start
   ```
   Seeded accounts:
   - **Admin** — **Email**: `admin@taskmanager.local`, **Password**: `Admin@12345`
   - **Employee (`user` role)** — **Email**: `employee@taskmanager.local`, **Password**: `Employee@12345`
   - **David (`user` role)** — **Email**: `david@taskmanager.local`, **Password**: `David@12345`

2. **Start the Angular Development Server** (from `frontend/`):
   ```bash
   npm start
   ```
   Open `http://localhost:4200` in your browser.

3. **Build for Production**:
   ```bash
   npm run build
   ```

---

## Available Frontend Routes

| Route | Guard | Allowed Roles | Description |
|---|---|---|---|
| `/login` | `guestGuard` | Unauthenticated | User login with validation & show/hide password |
| `/register` | `guestGuard` | Unauthenticated | New user registration (`user` role) |
| `/dashboard` | `authGuard` | `user`, `admin` | Role-aware dashboard, auth status, quick stats |
| `/tasks` | `authGuard` | `user`, `admin` | Task CRUD (Users: own tasks; Admin: all tasks) |
| `/profile` | `authGuard` | `user`, `admin` | Live user profile fetched from `GET /api/auth/me` |
| `/admin` | `authGuard`, `roleGuard` | `admin` only | User list, role management, system statistics |
| `/unauthorized` | `authGuard` | `user`, `admin` | `403 Access Denied` page |

---

## Authentication Workflow

1. **Login (`POST /api/auth/login`)**: `AuthService` sends credentials, receives a signed JWT (`token`) and `user` object, stores them in `localStorage` (`stm_auth_token`, `stm_auth_user`), and updates reactive signals.
2. **HTTP Interceptor (`authInterceptor`)**: Automatically attaches `Authorization: Bearer <token>` to all `/api/*` requests (except `/auth/login` and `/auth/register`).
3. **Browser Refresh**: On app initialization (`App.ngOnInit`), `AuthService` validates the stored JWT expiration (`exp` claim) and calls `GET /api/auth/me` to verify the session with the backend.
4. **Expired / Invalid Tokens**: `authGuard` and `authInterceptor` detect expired tokens or `401 Unauthorized` responses, clear the stored session, show an error notification, and redirect to `/login`.
5. **Logout**: Clears `localStorage` and signals, then redirects to `/login`.

---

## Authorization & Role-Based Access Control (RBAC)

- **Backend-Enforced**: All permissions are enforced by the Express backend (`authenticate`, `authorize('admin')`, and task ownership checks).
- **Frontend UX**:
  - `roleGuard` prevents non-admin users from navigating to `/admin` and redirects them to `/unauthorized`.
  - The sidebar hides the **Admin Panel** link for `user` accounts.
  - `403 Forbidden` responses from the backend are surfaced via error notifications.

---

## Testing

- **Backend API Suite** (from root):
  ```bash
  npm test
  ```
- **Frontend Unit Tests** (from `frontend/`):
  ```bash
  npm test
  ```
