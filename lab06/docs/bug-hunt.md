# Bug Hunt Log (Lab 08 — Part B)

- **Target app:** `e:\Quan\AI_04\lab06` (`Team Task Board` client — `Instructor/demos/bug-hunt/` was not present in the workspace, so 5 real bugs were hunted and fixed in `client/src/`).
- **Baseline tests:** `2 / 2` passing in `client/src/test/TasksPage.test.tsx` before starting.
- **Total bugs found:** `5 / 5`
- **Wrong initial hypothesis (≥ 1 required):** During Bug 2's test run, `TasksPage` timed out at 5000ms on `await screen.findByText('Write API routes')`. The initial guess was that `TasksPage.tsx` had an async state-update bug in `loadTasks()`. Reading the test output showed Bug 1's `vi.useFakeTimers()` threw before `vi.useRealTimers()` ran, leaking fake timers into Bug 2 and Bug 3 and freezing `waitFor`. Wrapping Bug 1 in `try/finally` fixed the false timeout immediately.

---

## Bug 1 — `isTaskOverdue` uses UTC date instead of local date
| Step | Notes |
|---|---|
| 1. Reproduce | Added test `"Bug 1: isTaskOverdue uses local date instead of UTC date"` with `vi.setSystemTime('2026-12-10T01:00:00+07:00')` and `dueDate: '2026-12-09'`. Failed: `expected false to be true`. |
| 2. Isolate | `client/src/components/generated/TaskCard.tsx` (`isTaskOverdue`). |
| 3. Hypothesize | `new Date().toISOString().slice(0, 10)` returns UTC date (`2026-12-09` at 01:00+07:00), so tasks due yesterday are not marked overdue between 00:00 and 06:59 Vietnam time. Verified by inspecting line 23. |
| 4. Fix | Added `getLocalTodayIso()` using `getFullYear()`, `getMonth() + 1`, `getDate()` in `TaskCard.tsx`. |
| 5. Regression | New test green; `npm run lint -w client && npm run build -w client` and all client tests green. |

**Time:** 4 min

---

## Bug 2 — Stale `assigneeFilter` hides remaining tasks after deleting filtered assignee's last task
| Step | Notes |
|---|---|
| 1. Reproduce | Added test `"Bug 2: resets assigneeFilter when the filtered assignee has no tasks left"` in `TasksPage.test.tsx` (filter `Bob`, delete `Bob`'s task, expect `Alice`'s task `"Design schema"` to become visible). |
| 2. Isolate | `client/src/pages/TasksPage.tsx` (`assigneeFilter` state & `assignees` `useMemo`). |
| 3. Hypothesize | Deleting the last task for `Bob` removes `'Bob'` from `assignees`, but `assigneeFilter` stays `'Bob'`, leaving the board empty with an unmatched `<select>` value. Verified in `TasksPage.tsx`. |
| 4. Fix | Added `useEffect` in `TasksPage.tsx` to reset `assigneeFilter` to `'all'` whenever `assigneeFilter !== 'all' && !assignees.includes(assigneeFilter)`. |
| 5. Regression | New test green; all existing tests green. |

**Time:** 4 min

---

## Bug 3 — `TaskDrawer` closes on `Escape` or backdrop click while `submitting` is in flight
| Step | Notes |
|---|---|
| 1. Reproduce | Added test `"Bug 3: ignores Escape key while drawer submission is in flight"` with a pending `createTask` promise; pressed `Escape` while `Saving...` was shown. |
| 2. Isolate | `client/src/components/generated/TaskDrawer.tsx` (`Escape` `keydown` listener & backdrop `onClick`). |
| 3. Hypothesize | Neither the `keydown` handler nor the backdrop `onClick` checks `submitting`, so pressing `Escape` mid-request closes the drawer and discards form/error visibility. |
| 4. Fix | Guarded both `Escape` and backdrop `onClick` with `if (!submitting) onClose()` (and added `submitting` to `useEffect` deps). |
| 5. Regression | New test green; all existing tests green. |

**Time:** 4 min

---

## Bug 4 — `isTaskOverdue` returns `true` when `dueDate` is empty or malformed
| Step | Notes |
|---|---|
| 1. Reproduce | Added test `"Bug 4: isTaskOverdue returns false when dueDate is empty or malformed"` with `dueDate: ''`. Failed: `expected true to be false`. |
| 2. Isolate | `client/src/components/generated/TaskCard.tsx` (`isTaskOverdue`). |
| 3. Hypothesize | Lexicographical comparison `'' < '2026-12-09'` evaluates to `true` in JavaScript, falsely flagging tasks with missing/malformed `dueDate` as overdue. |
| 4. Fix | Added `if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return false;` guard in `TaskCard.tsx`. |
| 5. Regression | New test green; `6/7` -> `7/7` after Bug 5. |

**Time:** 3 min

---

## Bug 5 — `TaskDrawer` does not validate `YYYY-MM-DD` format before calling `createTask`
| Step | Notes |
|---|---|
| 1. Reproduce | Added test `"Bug 5: TaskDrawer validates YYYY-MM-DD format before calling createTask"` with `dueDate: '20260-12-01'`. Failed: `Unable to find role="alert"` (`createTask` was called instead of showing inline error). |
| 2. Isolate | `client/src/components/generated/TaskDrawer.tsx` (`handleSubmit`). |
| 3. Hypothesize | `handleSubmit` only checked `if (!dueDate)` without matching the server's `/^\d{4}-\d{2}-\d{2}$/` regex, letting 5-digit years reach the API. |
| 4. Fix | Added `if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))` check returning `'Due date must be in YYYY-MM-DD format'` in `TaskDrawer.tsx`. |
| 5. Regression | All `7 / 7` tests in `TasksPage.test.tsx` pass; `npm run lint -w client && npm run build -w client` pass. |

**Time:** 3 min
