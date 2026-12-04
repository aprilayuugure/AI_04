# Team Task Board

A lightweight, role-based Kanban task board for 4–5 person university student project teams.

## Tech Stack
- **Frontend (`client/`):** React + Vite + TypeScript
- **Backend (`server/`):** Node.js + Express + TypeScript
- **Database:** Prisma ORM + SQLite (`server/prisma/dev.db`)
- **Validation:** `zod`

## Prerequisites
- Node.js v20+ and npm v10+

## Setup & Run (from `lab05/`)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` into `server/.env`:
   ```bash
   cp .env.example server/.env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example server/.env`)*

3. **Run database migration & seed demo accounts:**
   ```bash
   cd server
   npx prisma migrate dev
   npx prisma db seed
   cd ..
   ```

   **Demo Accounts:**
   - **Team Leader:** `leader@example.com` / `password123` (role: `leader`)
   - **Team Member:** `member@example.com` / `password456` (role: `member`)

4. **Start both client and server:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3000` (`/api/*` is proxied by Vite)

## Useful Commands
Run from `lab05/`:
- `npm run dev` — start client and server in watch mode
- `npm run lint` — run TypeScript type checks on both workspaces
- `npm run build` — build both `server` and `client`
- `npm test` — run server and client Vitest suites
- `npm run test:e2e` — run Playwright E2E tests

## API Endpoints (`US-01` & `US-02`)
- `POST /api/auth/login` — log in with `email`, `password`, `role` (`leader` | `member`) -> `{ token, user }` (`400` validation error, `401` invalid credentials, `403` role mismatch)
- `GET /api/auth/me` — verify `Authorization: Bearer <token>` -> `{ user }` (`401` if missing/expired)
- `POST /api/auth/logout` — invalidate current session token -> `{ ok: true }`
- `GET /api/tasks` — list all tasks
- `GET /api/tasks/:id` — get a single task
- `POST /api/tasks` — create a task (`400` `{ "error": "..." }` on validation failure)
- `PUT /api/tasks/:id` — update a task
- `DELETE /api/tasks/:id` — delete a task
