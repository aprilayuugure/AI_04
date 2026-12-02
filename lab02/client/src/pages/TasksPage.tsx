import { FormEvent, useEffect, useState } from 'react';
import {
  createTask,
  deleteTask,
  fetchTasks,
  Task,
  TaskPayload,
  TaskPriority,
  TaskStatus,
  updateTask,
} from '../api/tasks';

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

const EMPTY_FORM: TaskPayload = {
  title: '',
  description: '',
  status: 'todo',
  assignee: '',
  priority: 'medium',
  dueDate: '',
};

export interface TaskFilters {
  assignee: string;
  priority: TaskPriority | '';
  status: TaskStatus | '';
}

export function getUniqueAssignees(tasks: Task[]): string[] {
  return Array.from(
    new Set(tasks.map((task) => task.assignee.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
}

export function filterTasks(tasks: Task[], filters: TaskFilters): Task[] {
  return tasks.filter((task) => {
    if (filters.assignee && task.assignee.trim() !== filters.assignee) {
      return false;
    }
    if (filters.priority && task.priority !== filters.priority) {
      return false;
    }
    if (filters.status && task.status !== filters.status) {
      return false;
    }
    return true;
  });
}

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<TaskPayload>(EMPTY_FORM);
  const [filters, setFilters] = useState<TaskFilters>({
    assignee: '',
    priority: '',
    status: '',
  });

  const assignees = getUniqueAssignees(tasks);
  const hasActiveFilters = Boolean(
    filters.assignee || filters.priority || filters.status
  );
  const filteredTasks = filterTasks(tasks, filters);

  const clearFilters = () => {
    setFilters({ assignee: '', priority: '', status: '' });
  };

  const loadTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTasks();
      setTasks(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTasks();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.title.trim()) {
      setFormError('Title is required');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Description is required');
      return;
    }
    if (!form.assignee.trim()) {
      setFormError('Assignee is required');
      return;
    }
    if (!form.dueDate) {
      setFormError('Due date is required');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        const updated = await updateTask(editingId, form);
        setTasks((prev) => prev.map((t) => (t.id === editingId ? updated : t)));
      } else {
        const created = await createTask(form);
        setTasks((prev) => [created, ...prev]);
      }
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (task: Task) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
      assignee: task.assignee,
      priority: task.priority,
      dueDate: task.dueDate,
    });
    setFormError(null);
  };

  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    setError(null);
    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      if (editingId === task.id) resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  };

  const handleQuickStatus = async (task: Task, status: TaskStatus) => {
    setError(null);
    try {
      const updated = await updateTask(task.id, { status });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>Team Task Board</h1>
          <p className="subtitle">US-01: Task Management (SQLite + Prisma)</p>
        </div>
      </header>

      <div className="layout">
        <section className="panel">
          <h2>{editingId !== null ? 'Edit Task' : 'New Task'}</h2>
          <form onSubmit={handleSubmit} className="form" noValidate>
            {formError && (
              <div className="alert error" role="alert">
                {formError}
              </div>
            )}

            <label className="field">
              <span>Title *</span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Design database schema"
              />
            </label>

            <label className="field">
              <span>Description *</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What needs to be done?"
              />
            </label>

            <div className="grid-2">
              <label className="field">
                <span>Assignee *</span>
                <input
                  type="text"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                  placeholder="e.g., Alice"
                />
              </label>

              <label className="field">
                <span>Due Date *</span>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </label>
            </div>

            <div className="grid-2">
              <label className="field">
                <span>Status</span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as TaskStatus })
                  }
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label className="field">
                <span>Priority</span>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({ ...form, priority: e.target.value as TaskPriority })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={submitting}>
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Save Changes'
                    : 'Create Task'}
              </button>
              {editingId !== null && (
                <button type="button" className="btn" onClick={resetForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="list-header">
            <h2>
              {hasActiveFilters
                ? `Tasks (${filteredTasks.length} / ${tasks.length})`
                : `Tasks (${tasks.length})`}
            </h2>
            <button type="button" className="btn" onClick={() => void loadTasks()}>
              Refresh
            </button>
          </div>

          <div className="filter-bar">
            <select
              aria-label="Filter by assignee"
              value={filters.assignee}
              onChange={(e) =>
                setFilters({ ...filters, assignee: e.target.value })
              }
            >
              <option value="">All assignees</option>
              {assignees.map((assignee) => (
                <option key={assignee} value={assignee}>
                  {assignee}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  priority: e.target.value as TaskPriority | '',
                })
              }
            >
              <option value="">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  status: e.target.value as TaskStatus | '',
                })
              }
            >
              <option value="">All statuses</option>
              {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
            >
              Clear filters
            </button>
          </div>

          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}

          {loading ? (
            <p className="muted">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="muted">No tasks yet. Create one on the left.</p>
          ) : filteredTasks.length === 0 ? (
            <p className="muted">No tasks match the current filters.</p>
          ) : (
            <ul className="task-list">
              {filteredTasks.map((task) => (
                <li key={task.id} className="task-card">
                  <div className="task-top">
                    <span className={`badge priority-${task.priority}`}>
                      {task.priority}
                    </span>
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      onChange={(e) =>
                        void handleQuickStatus(task, e.target.value as TaskStatus)
                      }
                    >
                      {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <h3>{task.title}</h3>
                  <p className="task-desc">{task.description}</p>

                  <div className="task-meta">
                    <span>Assignee: {task.assignee}</span>
                    <span>Due: {task.dueDate}</span>
                  </div>

                  <div className="task-actions">
                    <button type="button" className="btn" onClick={() => handleEdit(task)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn danger"
                      onClick={() => void handleDelete(task)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
