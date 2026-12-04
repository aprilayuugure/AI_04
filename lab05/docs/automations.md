# Team Automations (`docs/automations.md`)

This document describes the reusable agent automations and MCP integrations configured for **Team Task Board**.

---

## 1. `/verify-and-fix` (Monorepo Lint, Build & Test-Fix Loop)

- **Location:** `.claude/commands/verify-and-fix.md`
- **Goal:** Replaces the repeated manual cycle of running `npm run lint`, `npm run build`, and `npm test` across `server/` and `client/`, reading errors, editing source files, and re-running checks until everything passes.
- **Design:**
  - **Type:** Custom slash command
  - **Inputs:** Optional `$ARGUMENTS` (e.g., workspace flag `-w server` or a specific test file path)
  - **Outputs:** A one-line pass summary, or a table of failures, root-cause fixes, changed files, and any unresolved issues
  - **Allowed tools:** `Read, Grep, Glob, Edit, Bash(npm run lint *), Bash(npm run build *), Bash(npm test *)` — scoped so it can inspect code, edit existing files, and run verification scripts, without arbitrary shell access or file creation.
- **How to run it:**
  - In Claude Code: `/verify-and-fix` or `/verify-and-fix -w server`
  - Prompt equivalent: *"Follow the instructions in `.claude/commands/verify-and-fix.md`"*
- **Before vs. after:**
  | Metric | Manual | With `/verify-and-fix` |
  |---|---|---|
  | Full check cycle (`lint` + `build` + `test`) | ~10 min to run, trace errors, and re-verify across both workspaces | ~25s per verification run; ~2 min total across 2–3 fix iterations during US-02 |
  | Quality | Easy to accidentally weaken a test or miss a client build error | Never touched `server/src/test/`, `client/src/test/`, or `e2e/` |
- **Safety:**
  - **Not allowed to:** Edit test files (`server/src/test/`, `client/src/test/`, `e2e/`), edit `.env`, install packages, or run arbitrary shell commands.
  - **How enforced:** `allowed-tools` restricts `Bash` to `npm run lint *`, `npm run build *`, and `npm test *`, and the prompt explicitly forbids modifying test directories (requiring the agent to stop and explain if a test appears wrong).
  - **Known gap:** The restriction against editing test directories is a prompt instruction rather than a hard tool-level block (`Edit` can technically target any existing file). Mitigated by verifying `git diff -- server/src/test client/src/test e2e` stays empty.

---

## 2. `code-reviewer` (PRD & Security Pre-PR Reviewer)

- **Location:** `.claude/agents/code-reviewer.md`
- **Goal:** Replaces manually checking every feature branch against `docs/PRD.md` acceptance criteria, `CLAUDE.md` conventions, and security/role-based authorization rules before opening a PR.
- **Design:**
  - **Type:** Subagent (isolated context)
  - **Inputs:** Current branch diff (`git status`, `git diff main` / `git diff main...HEAD`), `docs/PRD.md`, and `CLAUDE.md`
  - **Outputs:** Prioritized findings (`[HIGH/MED/LOW] file:line - problem - suggested fix`) and a final `Ready for PR: yes/no` verdict
  - **Allowed tools:** `Read, Grep, Glob, Bash` — intentionally excludes `Edit` and `Write` so the reviewer acts strictly as an independent auditor.
- **How to run it:**
  - In Claude Code: *"Use the `code-reviewer` subagent on my branch."* (or `@code-reviewer`)
- **Before vs. after:**
  | Metric | Manual | With `code-reviewer` |
  |---|---|---|
  | Pre-PR review time (`feat/us-02-login`) | ~15 min manual diff review | ~2 min automated review (~6 min including fixes in commit `8edb1b9`) |
  | Coverage & catches | Frequently missed subtle auth/session edge cases | Caught 6 concrete issues: timing-safe dummy password hash, expired session pruning on login, stale role rejection, case-insensitive `Bearer` parsing, client `401` vs. transient `500` Retry handling, and Playwright `e2e/globalSetup.ts` |
- **Safety:**
  - **Not allowed to:** Modify any files or run mutating git commands (`commit`, `push`, `reset`, etc.).
  - **How enforced:** `Edit` and `Write` are omitted from the `tools:` allowlist in `.claude/agents/code-reviewer.md`, and the system prompt restricts `Bash` to read-only inspection and verification commands.
  - **Known gap:** Although `Edit` and `Write` are omitted from `tools:`, the subagent has `Bash`, which could theoretically modify files via shell commands (e.g., redirection or `sed -i`). Mitigated by keeping default permission prompts so every `Bash` command requires user approval and checking `git status` is clean after review.

---

## 3. `/scaffold-resource` (Full-Stack REST Resource Scaffolder)

- **Location:** `.claude/commands/scaffold-resource.md`
- **Goal:** Automates scaffolding a full-stack REST resource (`zod` schema, Express router, `app.ts` mount, Supertest suite, and client `/api/*` helper) following `CLAUDE.md` conventions.
- **Design:**
  - **Type:** Custom slash command
  - **Inputs:** `<singular-resource> [field:type ...]` via `$ARGUMENTS`
  - **Outputs:** Plan + file list for approval first, followed by scaffolded server/client files and `lint`/`build`/`test` results
  - **Allowed tools:** `Read, Grep, Glob, Edit, Write, Bash(npm run lint *), Bash(npm run build *), Bash(npm test *)`
- **How to run it:**
  - In Claude Code: `/scaffold-resource board name:string teamId:number`
- **Before vs. after:**
  | Metric | Manual | With `/scaffold-resource` |
  |---|---|---|
  | New REST resource boilerplate + tests | ~25 min writing schema, router, tests, and client API manually | ~3–5 min (estimated; generates all 5 files matching `tasks` conventions before running checks) |
  | Consistency | Occasional `.js` import or `{ "error": "..." }` format mismatches | Mirrors `task.schema.ts`, `tasks.ts`, and `client/src/api/tasks.ts` templates |
- **Safety:**
  - **Not allowed to:** Touch `.env`, install npm packages, commit/push to `main`, or run Prisma migrations without confirmation.
  - **How enforced:** `Bash` is scoped to `npm run lint *`, `npm run build *`, and `npm test *`; `Write`/`Edit` are allowed because creating new resource files is required, while `.env`, package installation, and `main` commits are forbidden in the prompt (and `Write`/`Edit` target restriction is a prompt rule, mitigated by reviewing the proposed file list before approval).

---

## 4. Connected MCP Servers

### Playwright MCP (`.mcp.json`)
- **Goal:** Lets the agent launch a real browser against `http://localhost:5173` to test UI flows, verify DOM/state updates, and capture screenshots.
- **Design:** Project-scoped MCP server (`npx @playwright/mcp@latest`) shared via `.mcp.json`.
- **How to run it:** Start `npm run dev`, confirm connection with `/mcp`, then prompt the agent to navigate to `http://localhost:5173`, create/update a task, and take a screenshot.
- **Safety:** Uses only the official `@playwright/mcp` package, requires explicit per-user approval on first launch in Claude Code, and runs only against local dev servers.

### Weather MCP (`mcp-weather/weather-mcp-server.mjs`, Stretch)
- **Goal:** Demonstrates a custom 2-tool MCP server (`get_current_weather`, `get_forecast`) wrapping the free Open-Meteo API with Zod validation and friendly error messages.
- **How to run it:** Registered locally via `claude mcp add weather -- node <path>/mcp-weather/weather-mcp-server.mjs` and verified with `npx @modelcontextprotocol/inspector node <path>/mcp-weather/weather-mcp-server.mjs`.
- **Safety:** Read-only public API calls (no credentials/secrets), strict Zod input validation, and caught errors returned with `isError: true` instead of crashing.

---

## Exit Ticket: Risk of Giving an Agent More Tools

- **Risk:** **Over-privileged blast radius & prompt injection** — giving an agent unnecessary write, shell, or external network/MCP tools increases the chance of destructive changes (e.g., modifying tests to pass, leaking `.env` secrets, or executing untrusted commands/MCP payloads).
- **How to limit it:** Apply **least-privilege tool allowlists** (e.g., omitting `Edit`/`Write` on `code-reviewer`, scoping `Bash` in `/verify-and-fix` to `npm run lint/build/test`), and only register trusted/official MCP servers.
