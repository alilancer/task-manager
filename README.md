# Task manager (React + Laravel + MySQL)

Full-stack task manager with **JWT authentication**, per-user tasks, and a **REST API**. The repo is split into `client/` (React, Vite, Tailwind CSS) and `server/` (Laravel 10).

## Prerequisites
-> PHP 8.1+ and [Composer](https://getcomposer.org/)
-> MySQL 8 (or compatible)
-> Node.js 20+ and npm

## Project layout
─> client/     # React (Vite) + Tailwind — SPA
─> server/     # Laravel API, JWT, MySQL
─> README.md

## Backend (`server/`)

### Environment

1. Copy the environment file and generate keys:
   ```bash
   cd server
   copy .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   ```
2. Edit `server/.env`:
   - **Database:** set `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` (and `DB_HOST` / `DB_PORT` if needed).
   - **CORS:** `FRONTEND_URL` must match the Vite dev URL (default `http://localhost:5173`).
   - **App URL:** `APP_URL=http://localhost:8000` is typical for `php artisan serve`.

### Install and migrate
```bash
cd server
composer install
php artisan migrate
```

### Run the API
```bash
php artisan serve
```

API base URL: `http://localhost:8000/api`.

### REST routes (summary)

| Method |  Path                   | Auth | Description |
| POST   | `/api/auth/register`    | No   | Sign up (returns JWT) |
| POST   | `/api/auth/login`       | No   | Log in |
| GET    | `/api/auth/me`          | JWT  | Current user |
| POST   | `/api/auth/logout`      | JWT  | Invalidate token |
| POST   | `/api/auth/refresh`     | JWT  | Refresh token |
| GET    | `/api/tasks`            | JWT  | List current user’s tasks |
| POST   | `/api/tasks`            | JWT  | Create task |
| GET    | `/api/tasks/{id}`       | JWT  | Show task |
| PUT/PATCH | `/api/tasks/{id}`    | JWT  | Update task |
| DELETE | `/api/tasks/{id}`       | JWT  | Delete task |

Send `Authorization: Bearer <access_token>` and `Accept: application/json` on protected routes.

## Frontend (`client/`)

### Environment
- **Local dev:** leave `VITE_API_URL` unset. `vite.config.js` proxies `/api` to `http://localhost:8000`.
- **Production build:** set `VITE_API_URL` to your deployed API base (must include `/api`, e.g. `https://api.example.com/api`). Copy `client/.env.example` to `client/.env` and adjust.

### Install and run
```bash
cd client
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

### Production build
```bash
cd client
npm run build
```

Serve the `client/dist` output with any static host; point `VITE_API_URL` at your live API when building.
## Error handling
- **Laravel:** Validation errors return `422` with `errors` object. Failed auth returns `401`. Unknown API routes / missing models return `404` with a JSON `message` where applicable (`App\Exceptions\Handler`).
- **Client:** The API helper in `client/src/api/client.js` throws with a readable `message` for display.

## Troubleshooting
- **CORS errors:** Ensure `FRONTEND_URL` in `server/.env` exactly matches the browser origin (scheme, host, port).
- **401 on every request:** Confirm `JWT_SECRET` is set (run `php artisan jwt:secret`) and the client sends `Authorization: Bearer …`.
- **Database errors:** Verify MySQL is running and credentials in `server/.env` match a database you created (e.g. `CREATE DATABASE laravel;`).
