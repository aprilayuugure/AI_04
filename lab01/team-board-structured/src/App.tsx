import { useEffect, useState, type FormEvent } from "react";
import { loadTasks, saveTasks } from "./storage";
import { COLUMNS, STATUS_ORDER, type Task } from "./types";

const MAX_TITLE_LENGTH = 80;

function createTaskId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  function handleAddTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a task title.");
      return;
    }

    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setError(`Task title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }

    const trimmedAssignee = assignee.trim();
    const newTask: Task = {
      id: createTaskId(),
      title: trimmedTitle,
      ...(trimmedAssignee ? { assignee: trimmedAssignee } : {}),
      status: "todo",
      createdAt: new Date().toISOString(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setTitle("");
    setAssignee("");
    setError("");
  }

  function moveTask(id: string, direction: -1 | 1) {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) {
          return task;
        }

        const currentIndex = STATUS_ORDER.indexOf(task.status);
        const nextIndex = currentIndex + direction;
        if (nextIndex < 0 || nextIndex >= STATUS_ORDER.length) {
          return task;
        }

        return { ...task, status: STATUS_ORDER[nextIndex] };
      }),
    );
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Team Board</h1>
        <p className="subtitle">Track team tasks across To do, Doing, and Done.</p>
      </header>

      <form className="task-form" onSubmit={handleAddTask} noValidate>
        <div className="form-row">
          <div className="field field-title">
            <label htmlFor="task-title">Task title *</label>
            <input
              id="task-title"
              type="text"
              placeholder="e.g. Write PRD draft"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (error) {
                  setError("");
                }
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "task-title-error" : undefined}
            />
            {error && (
              <p id="task-title-error" className="error-message" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="field field-assignee">
            <label htmlFor="task-assignee">Assignee (optional)</label>
            <input
              id="task-assignee"
              type="text"
              placeholder="e.g. Lan"
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            Add task
          </button>
        </div>
      </form>

      <main className="board">
        {COLUMNS.map((column) => {
          const columnTasks = tasks.filter((task) => task.status === column.status);

          return (
            <section key={column.status} className="column" aria-label={column.label}>
              <div className="column-header">
                <h2>{column.label}</h2>
                <span className="count-badge">{columnTasks.length}</span>
              </div>

              {columnTasks.length === 0 ? (
                <p className="empty-state">No tasks here</p>
              ) : (
                <ul className="task-list">
                  {columnTasks.map((task) => {
                    const statusIndex = STATUS_ORDER.indexOf(task.status);
                    const canMoveLeft = statusIndex > 0;
                    const canMoveRight = statusIndex < STATUS_ORDER.length - 1;

                    return (
                      <li key={task.id} className="task-card">
                        <p className="task-title">{task.title}</p>

                        <div className="task-meta">
                          {task.assignee && (
                            <span className="task-assignee">{task.assignee}</span>
                          )}
                          <span className="task-date">{formatDate(task.createdAt)}</span>
                        </div>

                        <div className="task-actions">
                          <div className="move-buttons">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => moveTask(task.id, -1)}
                              disabled={!canMoveLeft}
                              aria-label={`Move "${task.title}" left`}
                            >
                              &larr;
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => moveTask(task.id, 1)}
                              disabled={!canMoveRight}
                              aria-label={`Move "${task.title}" right`}
                            >
                              &rarr;
                            </button>
                          </div>

                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => deleteTask(task.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}
