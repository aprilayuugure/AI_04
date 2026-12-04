# Team Task Board

A lightweight, role-based Kanban task board for 4–5 person university student project teams.

## Tech Stack
- **Frontend (`client/`):** React + Vite + TypeScript
- **Backend (`server/`):** Node.js + Express + TypeScript
- **Database:** Prisma ORM + SQLite (`server/prisma/dev.db`)
- **Validation:** `zod`

## Prerequisites
- Node.js v20+ and npm v10+

## Setup & Run (from `lab02/`)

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

3. **Run database migration:**
   ```bash
   cd server
   npx prisma migrate dev --name init
   cd ..
   ```

4. **Start both client and server:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3000` (`/api/*` is proxied by Vite)

## Useful Commands
Run from `lab02/`:
- `npm run dev` — start client and server in watch mode
- `npm run lint` — run TypeScript type checks on both workspaces
- `npm run build` — build both `server` and `client`

## API Endpoints (`US-01`)
- `GET /api/tasks` — list all tasks
- `GET /api/tasks/:id` — get a single task
- `POST /api/tasks` — create a task (`400` `{ "error": "..." }` on validation failure)
- `PUT /api/tasks/:id` — update a task
- `DELETE /api/tasks/:id` — delete a task
