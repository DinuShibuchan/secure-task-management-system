# API Documentation — Secure Task Management System

Base URL: `http://localhost:3000`

All protected endpoints require the `Authorization` header:
```
Authorization: Bearer <jwt_token>
```

---

## Health Check

### `GET /api/health`
Check if the API server is running.

**Response (`200 OK`)**
```json
{
  "status": "ok",
  "timestamp": "2026-12-14T10:00:00.000Z"
}
```

---

## Authentication Endpoints

### 1. Register a New User
`POST /api/auth/register`

Registers a new user with the default `user` role. Passwords are hashed using `bcryptjs` before storage.

**Request Body**
```json
{
  "name": "Alice User",
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Success Response (`201 Created`)**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 2,
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "user",
    "createdAt": "2026-12-14T10:00:00.000Z"
  }
}
```

**Error Responses**
- `400 Bad Request` — Missing/invalid fields or email already registered:
```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Email address is already registered"
  }
}
```

---

### 2. User Login
`POST /api/auth/login`

Validates user credentials and returns a signed JWT token.

**Request Body**
```json
{
  "email": "alice@example.com",
  "password": "Password123!"
}
```

**Success Response (`200 OK`)**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 2,
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "user",
    "createdAt": "2026-12-14T10:00:00.000Z"
  }
}
```

**Error Responses**
- `400 Bad Request` — Missing email or password.
- `401 Unauthorized` — Invalid email or password:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid email or password"
  }
}
```

---

### 3. Get Current User Profile
`GET /api/auth/me` (Protected)

**Success Response (`200 OK`)**
```json
{
  "user": {
    "id": 2,
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "user",
    "createdAt": "2026-12-14T10:00:00.000Z"
  }
}
```

---

## Task Management Endpoints

All endpoints below require a valid Bearer token (`401 Unauthorized` if missing, invalid, or expired).

### 1. Create a Task
`POST /api/tasks`

**Request Body**
```json
{
  "title": "Complete Week 7 Assessment",
  "description": "Implement JWT authentication and RBAC",
  "status": "In Progress"
}
```
- `title`: Required, non-empty string.
- `description`: Optional string (defaults to `""`).
- `status`: Optional; one of `"Pending"`, `"In Progress"`, `"Completed"` (defaults to `"Pending"`).

**Success Response (`201 Created`)**
```json
{
  "message": "Task created successfully",
  "task": {
    "id": 1,
    "title": "Complete Week 7 Assessment",
    "description": "Implement JWT authentication and RBAC",
    "status": "In Progress",
    "createdBy": 2,
    "creatorName": "Alice User",
    "creatorEmail": "alice@example.com",
    "createdAt": "2026-12-14T10:05:00.000Z",
    "updatedAt": "2026-12-14T10:05:00.000Z"
  }
}
```

---

### 2. Retrieve Tasks
`GET /api/tasks` (Optional query: `?status=Pending|In Progress|Completed`)

- **User role**: Returns only tasks created by the authenticated user.
- **Admin role**: Returns all tasks across all users.

**Success Response (`200 OK`)**
```json
{
  "tasks": [
    {
      "id": 1,
      "title": "Complete Week 7 Assessment",
      "description": "Implement JWT authentication and RBAC",
      "status": "In Progress",
      "createdBy": 2,
      "creatorName": "Alice User",
      "creatorEmail": "alice@example.com",
      "createdAt": "2026-12-14T10:05:00.000Z",
      "updatedAt": "2026-12-14T10:05:00.000Z"
    }
  ]
}
```

---

### 3. Retrieve a Specific Task
`GET /api/tasks/{id}`

- **User role**: Allowed only if `createdBy` matches the logged-in user (`403 Forbidden` otherwise).
- **Admin role**: Allowed for any task.
- Returns `404 Not Found` if the task does not exist.

**Success Response (`200 OK`)**
```json
{
  "task": {
    "id": 1,
    "title": "Complete Week 7 Assessment",
    "description": "Implement JWT authentication and RBAC",
    "status": "In Progress",
    "createdBy": 2,
    "creatorName": "Alice User",
    "creatorEmail": "alice@example.com",
    "createdAt": "2026-12-14T10:05:00.000Z",
    "updatedAt": "2026-12-14T10:05:00.000Z"
  }
}
```

---

### 4. Update a Task
`PUT /api/tasks/{id}`

- **User role**: Allowed only for their own tasks (`403 Forbidden` otherwise).
- **Admin role**: Allowed for any task.

**Request Body**
```json
{
  "title": "Complete Week 7 Assessment",
  "description": "Updated description",
  "status": "Completed"
}
```

**Success Response (`200 OK`)**
```json
{
  "message": "Task updated successfully",
  "task": {
    "id": 1,
    "title": "Complete Week 7 Assessment",
    "description": "Updated description",
    "status": "Completed",
    "createdBy": 2,
    "creatorName": "Alice User",
    "creatorEmail": "alice@example.com",
    "createdAt": "2026-12-14T10:05:00.000Z",
    "updatedAt": "2026-12-14T10:10:00.000Z"
  }
}
```

---

### 5. Delete a Task
`DELETE /api/tasks/{id}`

- **User role**: Allowed only for their own tasks (`403 Forbidden` otherwise).
- **Admin role**: Allowed for any task.

**Success Response (`200 OK`)**
```json
{
  "message": "Task deleted successfully",
  "taskId": 1
}
```

---

## Admin-Only Endpoints

All `/api/admin/*` endpoints require both authentication and the `admin` role (`403 Forbidden` for `user` role).

### 1. List All Users
`GET /api/admin/users`

**Success Response (`200 OK`)**
```json
{
  "users": [
    {
      "id": 1,
      "name": "System Admin",
      "email": "admin@taskmanager.local",
      "role": "admin",
      "createdAt": "2026-12-14T09:50:00.000Z"
    }
  ]
}
```

### 2. Update a User's Role
`PATCH /api/admin/users/{id}/role`

**Request Body**
```json
{
  "role": "admin"
}
```

**Success Response (`200 OK`)**
```json
{
  "message": "User role updated successfully",
  "user": {
    "id": 2,
    "name": "Alice User",
    "email": "alice@example.com",
    "role": "admin",
    "createdAt": "2026-12-14T10:00:00.000Z"
  }
}
```

### 3. System Statistics
`GET /api/admin/stats`

**Success Response (`200 OK`)**
```json
{
  "stats": {
    "totalUsers": 2,
    "totalTasks": 3,
    "tasksByStatus": {
      "Pending": 1,
      "In Progress": 1,
      "Completed": 1
    }
  }
}
```
