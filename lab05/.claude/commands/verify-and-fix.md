---
description: Run lint, build, and tests, fix failures in source code (never tests), repeat up to 3 times
argument-hint: [optional workspace or test file]
allowed-tools: Read, Grep, Glob, Edit, Bash(npm run lint *), Bash(npm run build *), Bash(npm test *)
---
Run `npm run lint && npm run build && npm test $ARGUMENTS`.

If all checks pass, reply with a one-line summary and stop.

If any check fails:
1. Summarize each failure in one line (`check/test -> reason`).
2. Fix **only application source code** (`server/src/` or `client/src/`, keeping strict TypeScript with no `any`).
   - **Never** edit files in `server/src/test/`, `client/src/test/`, `e2e/`, or `.env`.
   - If you believe a test is wrong, stop and explain why instead of changing it.
3. Re-run `npm run lint && npm run build && npm test $ARGUMENTS`. Repeat at most 3 times.

Finish with a table of failures and fixes, the files changed, and anything unresolved.
