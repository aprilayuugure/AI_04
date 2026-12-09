# Review Comparison: Human vs AI (Lab 08)

## Setup
- **PR reviewed:** `<PR link>` (Peer Team: `<Team Name>`, Story: `<US-xx>`, `<lines>` lines, `<files>` files)
- **Our PR reviewed by peer team:** `<Our PR link>` (`sec/scan-and-fix`, 334 insertions / 1 deletion, 9 files)
- **Human reviewers:** `<N>` reviewers, total `<M>` person-minutes
- **AI reviewer:** `<Tool / Model>`, Lab 08 prompt (`plan mode`), `<M>` minutes
- **Judged by:** Author team (`<Team Name>`)

---

## Comment-by-Comment Scoring

*(Severity: `H` = broken feature / AC / security; `M` = fix before merge; `L` = minor readability/style)*

| # | Source | Category | File:line | Valid? | Sev. | Found by other side? | Notes |
|---|---|---|---|---|---|---|---|
| H1 | Human | | | | | | |
| H2 | Human | | | | | | |
| A1 | AI | | | | | | |
| A2 | AI | | | | | | |

---

## Metrics Summary

| Metric | How to calculate | Human | AI |
|---|---|---|---|
| Total comments | Count | | |
| Valid comments | Count (`Valid? = Yes`) | | |
| Precision | `Valid / Total` | | |
| High-severity valid findings | Count (`Valid? = Yes` & `Sev. = H`) | | |
| Valid findings found only by this side | Count (`Valid? = Yes` & `Found by other = No`) | | |
| Time | Person-minutes (Human) / Minutes (AI) | | |
| Valid findings per 10 min | `Valid / Time * 10` | | |

### By Category

| Category | Human valid | AI valid |
|---|---|---|
| `correctness` | | |
| `security` | | |
| `performance` | | |
| `readability` | | |
| `tests` | | |
| `api-design` | | |
| `ux` | | |
| `docs` | | |

---

## Representative Examples
- **Only humans found:** `<id + file:line + why AI missed it>`
- **Only AI found:** `<id + file:line + why humans missed it>`
- **AI false positive:** `<id + file:line + why it is not a real issue>`
- **Human false positive (if any):** `<id + file:line + explanation>`

---

## Heuristics (Part C — 3 to 5 Data-Backed Rules)
*(Based on observed Lab 07 security review + Lab 08 Part B 5-bug hunt; add peer-PR numbers after Part A.)*

1. **Always reproduce and verify the hypothesis before letting the agent edit:** In `docs/bug-hunt.md`, `1 / 5` initial hypotheses (Bug 2's 5000ms `waitFor` timeout) was wrong—it was caused by Bug 1's leaked `vi.useFakeTimers()`, not `TasksPage.tsx`. Require a failing test and verified root cause before any fix.
2. **Use AI review to catch missing server guards that SAST misses, then verify with HTTP tests:** In `docs/security-report.md`, Semgrep returned `0 / 13` findings while AI review caught `4` real server gaps (`F1`–`F3` + missing auth); moreover, Supertest proved `cors({ origin: allowedOrigin })` still sent `Access-Control-Allow-Origin` for untrusted origins until changed to `[allowedOrigin]`.
3. **Explicitly test timezone and input-format boundaries on AI-generated UI:** `3 / 5` bugs in `docs/bug-hunt.md` (`Bug 1` UTC `toISOString()` failing at `01:00+07:00`, `Bug 4` `'' < today` returning `true`, `Bug 5` 5-digit year bypassing client validation) came from boundary/locale assumptions in generated components.
4. **Test cross-component state flows, not just isolated renders:** `2 / 5` bugs (`Bug 2` stale `assigneeFilter` after deleting a task, `Bug 3` `Escape` closing `TaskDrawer` while `submitting`) only appeared when exercising `TasksPage` + `TaskDrawer` together.

---

## Limitations
- Single PR sample (`<lines>` lines); author team knew which comments came from AI vs humans; results depend on prompt wording and model version.
