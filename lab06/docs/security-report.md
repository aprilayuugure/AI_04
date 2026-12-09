# Security Report — Team Task Board (Lab 07)

## 1. Scan Summary (Part A)
- **Semgrep (SAST):** `semgrep scan --config auto server/src client/src` → **0 findings** across 13 files (110 rules run).
- **`npm audit --workspaces`:** **5 high** severity advisories (`zod < 4.6.6`, `deepmerge-ts < 8.0.0`, `effect <= 3.22.0`).
- **AI Security Review + 5-Point Manual Check:** 4 code/config findings identified (`1` High known risk, `3` Medium to fix now).

---

## 2. Unified Triage Table (Part B)

| Source | Finding | File:line | Real issue? | Sev. | Decision |
|---|---|---|---|---|---|
| AI review + Manual | No authentication or task ownership check (`PUT`/`DELETE` open to any caller) | `server/src/routes/tasks.ts:15-116` | Yes | H | Known risk (out of scope until `US-02` login is built; add `ownerId` + `403` check with `US-02`) |
| AI review + Manual | No global Express error handler; malformed JSON returns HTML with stack trace | `server/src/app.ts:5-16` | Yes | M | **Fix now (F1)** |
| AI review | Wildcard CORS (`cors()`) and no explicit tight JSON body size limit | `server/src/app.ts:7-8` | Yes | M | **Fix now (F2)** |
| AI review | Unbounded string lengths (`title`, `description`, `assignee` lack `.max()`) and `updateTaskSchema` accepts `{}` | `server/src/schemas/task.schema.ts:6-17` | Yes | M | **Fix now (F3)** |
| `npm audit` | `zod < 4.6.6` memory exhaustion on oversized constrained collections (`GHSA-mrhx-c7xc-m3w5`) | `server/package.json` (`dependencies`) | Yes (prod) | H | Mitigate now via `16kb` body limit + `.max()` bounds (`F2`, `F3`); schedule breaking upgrade to `zod@4` |
| `npm audit` | `deepmerge-ts < 8.0.0` (`GHSA-ggr8-5vv4-36mx`) & `effect <= 3.22.0` (`GHSA-7589-6fvf-x4pw`) via `prisma` → `@prisma/config` | `server/package.json` (`devDependencies`) | Yes (dev only) | H | Later: run `npm audit fix` (CLI/dev only, not in Express runtime) |
| Manual | SQL injection via Prisma ORM queries | `server/src/routes/tasks.ts:17-110` | False positive | - | Ignore: all queries use parameterised Prisma methods; zero `$queryRaw` / `$executeRaw` calls |
| Manual | Cross-site scripting (XSS) in React UI | `client/src/` | False positive | - | Ignore: zero `dangerouslySetInnerHTML` / `innerHTML`; React escapes all rendered task fields |

---

## 3. 5-Point Manual Self-Check

| # | Check | Result | Notes |
|---|---|---|---|
| 1 | Can a logged-in user modify/delete another user's data? | **Open (Known risk)** | `US-02` login is not implemented yet; any caller can modify/delete any task by `:id`. Tracked to fix with `US-02`. |
| 2 | Are passwords hashed with `bcrypt` or `argon2`? | **N/A** | No `User` or password model exists in `server/prisma/schema.prisma` yet. |
| 3 | Any secrets (JWT, API key, DB URL) in code or git history? | **Clean** | `0` hardcoded secrets; `.env` and `server/.env` have never been committed. |
| 4 | Does user input render via `dangerouslySetInnerHTML`? | **Clean** | `0` occurrences in `client/src/`. |
| 5 | Does the API leak stack traces on error? | **Yes (Fixing in F1)** | Malformed JSON triggers Express's default HTML error page with stack trace. |

---

## 4. Fixes (Part C)

### F1 — Global Express Error Handler Prevents Stack Trace Leaks (Medium)
- **Risk:** Sending malformed JSON (`POST /api/tasks` with `Content-Type: application/json` and body `{bad`) or triggering an unhandled error caused Express's default error handler to return an HTML page containing a stack trace and local file paths.
- **Before -> after:** (`server/src/app.ts`, commit `b3da043`)
  ```diff
  + app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  +   console.error('Unhandled server error:', err);
  +   if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
  +     res.status(400).json({ error: 'Invalid JSON payload' });
  +     return;
  +   }
  +   if (typeof err === 'object' && err !== null && 'type' in err && (err as { type?: unknown }).type === 'entity.too.large') {
  +     res.status(413).json({ error: 'Payload too large' });
  +     return;
  +   }
  +   res.status(500).json({ error: 'Internal server error' });
  + });
  ```
- **Why the fix works:** A 4-argument Express error middleware intercepts all middleware/route errors, logs details only on the server (`console.error`), and returns a generic JSON `{ "error": "..." }` response to the client.
- **Evidence:** New test `"returns generic JSON error without stack trace on malformed JSON"` in `server/src/test/tasks.test.ts` (red before fix, green after).

### F2 — Restrict CORS Origin and Cap JSON Body Size at 16kb (Medium)
- **Risk:** `app.use(cors())` allowed cross-origin requests from any site (`*`), and `express.json()` had no tight payload limit, increasing exposure to CSRF-style cross-origin calls and oversized JSON payloads.
- **Before -> after:** (`server/src/app.ts`, `.env.example`, commit `01205cb`)
  ```diff
  - app.use(cors());
  - app.use(express.json());
  + const allowedOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  + app.use(cors({ origin: [allowedOrigin] }));
  + app.use(express.json({ limit: '16kb' }));
  ```
- **Why the fix works:** Passing `[allowedOrigin]` to `cors()` omits `Access-Control-Allow-Origin` for untrusted origins, and `limit: '16kb'` rejects oversized request bodies with `413 Payload too large` before parsing/validation.
- **Evidence:** New tests `"restricts CORS to configured client origin"` and `"rejects JSON payloads larger than 16kb with 413"` in `server/src/test/tasks.test.ts` (red before fix, green after).

### F3 — Add Zod String Bounds, Strict Object Mode, and Non-Empty Update Check (Medium)
- **Risk:** `title`, `description`, and `assignee` had no `.max()` bounds, unknown fields were not explicitly rejected, and `PUT /api/tasks/:id` accepted an empty `{}` body.
- **Before -> after:** (`server/src/schemas/task.schema.ts`, commit `42c5485`)
  ```diff
  - title: z.string().trim().min(1, 'Title is required'),
  - description: z.string().trim().min(1, 'Description is required'),
  - assignee: z.string().trim().min(1, 'Assignee is required'),
  + title: z.string().trim().min(1, 'Title is required').max(120, 'Title must be at most 120 characters'),
  + description: z.string().trim().min(1, 'Description is required').max(2000, 'Description must be at most 2000 characters'),
  + assignee: z.string().trim().min(1, 'Assignee is required').max(80, 'Assignee must be at most 80 characters'),
  ...
  + .strict();
  + export const updateTaskSchema = createTaskSchema.partial().strict().refine((data) => Object.keys(data).length > 0, { message: 'At least one field is required' });
  ```
- **Why the fix works:** `.max()` caps stored string sizes, `.strict()` rejects unexpected properties (such as `ownerId`) with `400`, and `.refine()` prevents empty `PUT` payloads.
- **Evidence:** New test `"rejects oversized title, unknown fields, and empty PUT body"` in `server/src/test/tasks.test.ts` (red before fix, green after).
