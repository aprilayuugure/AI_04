# AI Engineering Log – Quan (AI_04)

> Individual. File: `logs/<your-name>.md` in the team repo. At least **one entry per week** from Session 3.
> The goal is to show that you **directed, checked and understood** the agent's work. Short and honest beats long and polished.

## 2026-12-02 – US-05 Filter and View Board Status (pair: Quan + <teammate>)

**Plan from the agent:** 2 steps (filter logic + UI/CSS) using client-side `Array.filter` in `TasksPage.tsx` with no new dependencies or backend changes.
**What we changed in the plan:** Asked the agent to split the plan into 4 smaller single-diff steps and save the checklist to `docs/notes/us-02.md` before writing any code.
**What the agent got wrong:**
- Initially suggested `mkdir -p .github` (Linux/Bash syntax) instead of a PowerShell-compatible command for Windows.
- Had to split `useState` wiring across Steps 1–3 carefully because TypeScript's `noUnusedLocals` fails if setters are declared before the UI step uses them.
**Prompt that worked well:** "Implement only step 1 of the plan in docs/notes/us-02.md. Stop after step 1 and tell me how to verify it."
**What I learned:** Splitting the plan into small steps and running `npm run lint && npm run build` after each step keeps every commit clean and easy to review.
**Rule added to CLAUDE.md:** "Implement one small step at a time and run `npm run lint && npm run build` after every step."

---

## Final reflection (Session 10, ~1 page)
1. How did your way of working with the agent change from Session 1 to Session 9?
2. One situation where the agent saved you a lot of time, and one where it cost you time.
3. Which parts of the product can you explain line by line? Which parts can't you, and why?
4. Your personal rules for using coding agents from now on (3–5 rules).
