# HelpHub — Community Support Platform

HelpHub is a responsive React application backed by a Spring Boot REST API and PostgreSQL. It supports requester and volunteer accounts, request review and assignment, community events, donation campaigns, notifications, and database-driven admin analytics. There is no demo data: the dashboards and lists are populated from the connected database.

## Requirements

- Node.js 20 or newer and npm
- Java 17 or newer
- Maven 3.9+ (or use the Maven wrapper when present)
- PostgreSQL 15 or newer

## PostgreSQL setup

Create a PostgreSQL database named `helphub_db` using your local PostgreSQL administrator account:

```sql
CREATE DATABASE helphub_db;
```

Configure the backend with the connection details you created. Do not commit credentials:

```powershell
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/helphub_db"
$env:DATABASE_USERNAME = "<your PostgreSQL username>"
$env:DATABASE_PASSWORD = "<your PostgreSQL password>"
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$env:CORS_ALLOWED_ORIGIN = "http://localhost:5173"
```

`JWT_SECRET` must be at least 32 characters. Flyway applies the schema migrations automatically at backend startup. Hibernate validates the migrated schema and does not create or alter tables.

An optional PostgreSQL-only Compose service is included. Set your own `DATABASE_USERNAME` and `DATABASE_PASSWORD`, then run `docker compose up -d postgres` from the project root.

The first administrator must be provisioned by the PostgreSQL owner. Register a normal account, then promote that account explicitly:

```sql
UPDATE users SET role = 'ADMIN' WHERE email = '<the account email>';
```

Public registration intentionally does not allow users to assign themselves the ADMIN role.

## Run locally

Start the backend after setting the environment variables above:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. The API listens at <http://localhost:8080/api>. To point the frontend at another API, set `VITE_API_URL` in `frontend/.env.local`, for example `VITE_API_URL=http://localhost:8080/api`.

## Features

- BCrypt password hashing, JWT bearer authentication, profile and password updates, and role-based API access.
- Request creation, search and filtering, requester tracking/cancellation, administrator approval/rejection, and volunteer assignment/completion.
- Volunteer assignment uses a database row lock and a unique partial index to prevent concurrent acceptance of the same request.
- Community event creation/registration with capacity checks, plus campaign creation and financial/item pledge tracking. HelpHub records pledges but does not process payments.
- Notifications for request assignments, completed tasks, event registrations, and donation pledges.
- Database-derived request, volunteer, user, event, category, status, monthly-completion, and activity analytics.
- Flyway-managed PostgreSQL schema, foreign keys, uniqueness constraints, and indexes.

## API overview

| Area | Routes |
| --- | --- |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login` |
| Profile | `GET/PUT /api/users/profile`, `PUT /api/users/password` |
| Requests | `GET/POST /api/requests`, `GET/PUT/DELETE /api/requests/{id}`, `GET /api/requests/mine`, `PUT /api/requests/{id}/status` |
| Volunteers | `GET /api/volunteers/requests`, `POST /api/volunteers/accept/{requestId}`, `GET /api/volunteers/my-tasks`, `GET /api/volunteers/stats`, `PUT /api/volunteers/tasks/{id}/complete` |
| Events | `GET/POST /api/events`, `GET/DELETE /api/events/{id}`, `POST /api/events/{id}/register` |
| Donations | `GET/POST /api/donations`, `POST /api/donations/{id}/pledge` |
| Administration | `GET /api/admin/dashboard`, `/api/admin/analytics`, `/api/admin/users`, `/api/admin/requests`; `PUT /api/admin/users/{id}/role` |
| Notifications | `GET /api/notifications`, `PUT /api/notifications/{id}/read` |

Protected routes require `Authorization: Bearer <JWT>`. User-facing errors return JSON with `timestamp`, `status`, `error`, `message`, and `path`.

## Validation

```powershell
cd frontend
npm run build
cd ..\backend
.\mvnw.cmd test
```

Backend integration and live API checks require a reachable PostgreSQL instance configured with the environment variables above.
