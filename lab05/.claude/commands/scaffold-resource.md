---
description: Scaffold a full-stack REST resource (Zod, Express, Supertest, client API) following CLAUDE.md
argument-hint: <singular-resource> [field:type ...]
allowed-tools: Read, Grep, Glob, Edit, Write, Bash(npm run lint *), Bash(npm run build *), Bash(npm test *)
---
Scaffold a resource for `$ARGUMENTS`. If empty, ask for `<singular>` and fields, then stop.

1. Read `CLAUDE.md`, `server/prisma/schema.prisma`, `server/src/schemas/task.schema.ts`, `server/src/routes/tasks.ts`, `server/src/app.ts`, and `client/src/api/tasks.ts` to match conventions.
2. Show the list of files to create/edit first. If the Prisma model is missing, propose it and ask before migrating.
3. Create/update (strict TypeScript, no `any`, `.js` relative imports in `server/`):
   - `server/src/schemas/<singular>.schema.ts` — Zod create/update schemas + inferred types
   - `server/src/routes/<plural>.ts` — CRUD `/api/<plural>` (`400 { "error": "..." }`, `404`, `201`)
   - `server/src/app.ts` — mount router at `/api/<plural>`
   - `server/src/test/<plural>.test.ts` — Supertest tests (`200`/`201`, `400`, `404`)
   - `client/src/api/<plural>.ts` — typed `fetch` helpers using `/api/<plural>` (never `localhost:3000`)
4. Safety: Never touch `.env`, install packages, or commit/push to `main`.
5. Run `npm run lint && npm run build && npm test -w server` and summarize files + results.
