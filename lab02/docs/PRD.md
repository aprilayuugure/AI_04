# Product Requirements Document (PRD) — Team Task Board

**Version:** 1.0  
**Target Timeline:** 7 weeks (part-time, 4–5 student developers)  
**Stack:** React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma + SQLite (`zod` validation)

---

## 1. Problem Statement & Target Users
University student project teams (4–5 members) lose visibility into task ownership and progress when coordinating through group chats or manually updated spreadsheets. Two common failure modes occur:
1. Two teammates accidentally work on the same task.
2. A teammate's work depends on another person's unfinished task, and they cannot tell its current status.

**Goal:** Provide a lightweight, role-based shared task board where a **Team Leader** divides and coordinates workload across **Team Members**, and every member can see and update task status clearly.

---

## 2. User Roles
- **Team Leader:** Creates teams/boards, adds members, creates/edits/deletes tasks, and assigns tasks to team members.
- **Team Member:** Views their team's board and updates the status of tasks assigned to them.

---

## 3. Must-Have User Stories (v1 Scope)

### US-01: Manage Tasks on a Board (Core CRUD — Team Leader)
**As a** Team Leader,  
**I want to** create, view, edit, and delete tasks on a board with title, description, status (`To Do`, `In Progress`, `Done`), assignee, priority (`Low`, `Medium`, `High`), and due date,  
**So that** workload is clearly divided and every teammate knows what they own.

**Acceptance Criteria:**
1. **Given** I am logged in as a Team Leader on a board and click **New Task**, **when** I fill in all required fields (`title`, `description`, `status`, `assignee`, `priority`, `dueDate`) and submit, **then** a `POST /api/tasks` request returns `201` and the new task appears in the selected status column and persists after a page reload.
2. **Given** I submit the task form with an empty `title` (or any missing required field), **when** I click **Save**, **then** I see an inline validation message (e.g., `"Title is required"`) and no `POST`/`PUT` request is sent; if sent directly to the API, the server returns `400` with `{ "error": "..." }`.
3. **Given** an existing task on the board, **when** I edit its `assignee` or `priority` and save, **then** `PUT /api/tasks/:id` returns `200` and the updated fields appear immediately on the card and persist in SQLite.
4. **Given** an existing task on the board, **when** I click **Delete** and confirm, **then** `DELETE /api/tasks/:id` returns `200` and the task is removed from both the board and the database.

---

### US-02: User Login with Role Selection
**As a** student user,  
**I want to** log in with my credentials and selected role (`Team Leader` or `Team Member`),  
**So that** the app enforces who can assign tasks versus who can only update their own tasks.

**Acceptance Criteria:**
1. **Given** I am on the Login page, **when** I enter valid credentials and select a role, **then** I am redirected to my team boards dashboard and my session persists across page refreshes.
2. **Given** I submit invalid credentials or leave email/password empty, **when** I click **Log In**, **then** I see `"Invalid email or password"` (or field-specific error) and remain on the Login page.

---

### US-03: Create and Switch Between Teams & Boards
**As a** Team Leader,  
**I want to** create and switch between multiple teams and boards,  
**So that** I can organize separate course projects or sprints in one account.

**Acceptance Criteria:**
1. **Given** I am logged in as a Team Leader, **when** I create a new team with a non-empty name, **then** the team appears in my team switcher and persists in the database.
2. **Given** a team exists, **when** I create a new board inside that team and select it, **then** only tasks belonging to that board are displayed.

---

### US-04: Update Own Task Status (Team Member)
**As a** Team Member,  
**I want to** update the status (`To Do`, `In Progress`, `Done`) of tasks assigned to me,  
**So that** my teammates and leader can see my real-time progress without asking in chat.

**Acceptance Criteria:**
1. **Given** I am logged in as a Team Member and a task is assigned to me, **when** I change its status from `To Do` to `In Progress`, **then** `PUT /api/tasks/:id` returns `200` and the task moves to the `In Progress` column.
2. **Given** I am logged in as a Team Member and a task is assigned to *another* teammate, **when** I view that task, **then** status/edit/delete controls are disabled in the UI, and any direct API attempt to modify it returns `403` with `{ "error": "Forbidden" }`.

---

### US-05: Filter and View Board Status
**As a** team member or leader,  
**I want to** filter tasks on the board by assignee, priority, or status,  
**So that** I can quickly check whether a teammate's task is finished before starting dependent work.

**Acceptance Criteria:**
1. **Given** a board has 10+ tasks across multiple assignees, **when** I select a specific teammate in the assignee filter, **then** only tasks assigned to that teammate are shown across all columns.
2. **Given** an active filter is applied, **when** I click **Clear filters**, **then** all tasks on the current board are visible again.

---

## 4. Should / Could / Won't (MoSCoW)

- **Should:**
  - `US-06`: Visual indicator for overdue tasks (`dueDate < today` and `status !== 'done'`).
  - `US-07`: Search tasks by title keyword.
- **Could:**
  - `US-08`: Drag-and-drop cards between columns (in addition to status dropdown/buttons).
  - `US-09`: Team leader workload summary (count of tasks per member).
- **Won't (for v1):**
  - Role-switching within an active session without re-login.
  - Custom board columns beyond `To Do`, `In Progress`, `Done`.

---

## 5. Out of Scope (v1)
The following features are **explicitly excluded** from v1 to fit the 7-week part-time schedule:
- Email or push notifications
- Task comments, mentions, or in-app chat
- Explicit task dependency / blocking links between tasks
- File attachments on tasks
- Analytics dashboards or burndown charts
- Native mobile apps
