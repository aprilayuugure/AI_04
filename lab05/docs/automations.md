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
  - **Before:** ~5–10 minutes per iteration manually running lint/build/test across both workspaces, tracing TypeScript/Supertest errors, and re-running commands.
  - **After:** ~1–2 minutes automated loop (capped at 3 iterations) with consistent strict-TS fixes and a structured summary table.
- **Safety:**
  - **Not allowed to:** Edit test files (`server/src/test/`, `client/src/test/`, `e2e/`), edit `.env`, install packages, or run arbitrary shell commands.
  - **How enforced:** `allowed-tools` restricts `Bash` to `npm run lint *`, `npm run build *`, and `npm test *`, and the prompt explicitly forbids modifying test directories (requiring the agent to stop and explain if a test appears wrong).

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
  - **Before:** ~10–15 minutes of manual diff review, frequently missing subtle convention checks (e.g., hardcoded `localhost:3000`, `{ "error": "..." }` response shape, or missing `403` role checks).
  - **After:** ~1–2 minutes for a repeatable checklist covering PRD acceptance criteria, Zod validation, strict TypeScript (`no any`), lint/build/tests, and security hygiene.
- **Safety:**
  - **Not allowed to:** Modify any files or run mutating git commands (`commit`, `push`, `reset`, etc.).
  - **How enforced:** `Edit` and `Write` are omitted from the `tools:` allowlist in `.claude/agents/code-reviewer.md`, and the system prompt restricts `Bash` to read-only inspection and verification commands.

---

## 3. Connected MCP Servers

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
