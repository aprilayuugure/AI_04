import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Loader2, Plus, Square } from 'lucide-react';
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
import { TaskCard } from '../components/generated/TaskCard';
import { DrawerMode, TaskDrawer } from '../components/generated/TaskDrawer';

const COLUMNS: { value: TaskStatus; label: string; icon: typeof Square }[] = [
  { value: 'todo', label: 'To Do', icon: Square },
  { value: 'in_progress', label: 'In Progress', icon: Loader2 },
  { value: 'done', label: 'Done', icon: CheckCircle2 },
];

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [drawerMode, setDrawerMode] = useState<DrawerMode>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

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

  const assignees = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.assignee))).sort(),
    [tasks],
  );

  useEffect(() => {
    if (assigneeFilter !== 'all' && !assignees.includes(assigneeFilter)) {
      setAssigneeFilter('all');
    }
  }, [assigneeFilter, assignees]);

  const hasFilters = assigneeFilter !== 'all' || priorityFilter !== 'all';

  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (assigneeFilter === 'all' || t.assignee === assigneeFilter) &&
          (priorityFilter === 'all' || t.priority === priorityFilter),
      ),
    [tasks, assigneeFilter, priorityFilter],
  );

  const openCreate = () => {
    setSelectedTask(null);
    setDrawerError(null);
    setDrawerMode('create');
  };

  const openView = (task: Task) => {
    setSelectedTask(task);
    setDrawerError(null);
    setDrawerMode('view');
  };

  const openEdit = (task: Task) => {
    setSelectedTask(task);
    setDrawerError(null);
    setDrawerMode('edit');
  };

  const closeDrawer = () => {
    setDrawerMode(null);
    setSelectedTask(null);
    setDrawerError(null);
  };

  const handleSave = async (payload: TaskPayload, id?: number) => {
    setSubmitting(true);
    setDrawerError(null);
    try {
      if (id !== undefined) {
        const updated = await updateTask(id, payload);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        const created = await createTask(payload);
        setTasks((prev) => [created, ...prev]);
      }
      closeDrawer();
    } catch (err) {
      setDrawerError(err instanceof Error ? err.message : 'Failed to save task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: number, status: TaskStatus) => {
    setError(null);
    try {
      const updated = await updateTask(id, { status });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this task?')) return;
    setError(null);
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (selectedTask?.id === id) {
        closeDrawer();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task');
    }
  };

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-s4 px-s6 py-s4">
          <div className="flex items-center gap-s3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-surface">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-h1 text-ink">Team Task Board</h1>
              <p className="text-body text-ink-muted">
                Tasks ({tasks.length}) · Track ownership and progress
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-s2 rounded-lg bg-primary px-s4 py-s2 text-body font-semibold text-surface transition hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary-soft"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Task
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-s6 py-s6">
        <section
          aria-label="Task filters"
          className="mb-s5 flex flex-col gap-s3 rounded-xl border border-border bg-surface p-s4 sm:flex-row sm:flex-wrap sm:items-center"
        >
          <div className="flex flex-col gap-s1 sm:flex-row sm:items-center sm:gap-s2">
            <label htmlFor="filter-assignee" className="text-xs font-medium text-ink-muted">
              Assignee
            </label>
            <select
              id="filter-assignee"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface-muted px-s3 py-s1 text-body text-ink focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <option value="all">All assignees</option>
              {assignees.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-s1 sm:flex-row sm:items-center sm:gap-s2">
            <label htmlFor="filter-priority" className="text-xs font-medium text-ink-muted">
              Priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              className="w-full rounded-lg border border-border bg-surface-muted px-s3 py-s1 text-body text-ink focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setAssigneeFilter('all');
                setPriorityFilter('all');
              }}
              className="rounded-lg border border-border px-s3 py-s1 text-xs font-medium text-ink-muted transition hover:bg-surface-muted hover:text-ink focus:outline-none focus:ring-2 focus:ring-primary-soft"
            >
              Clear filters
            </button>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="mb-s4 rounded-lg border border-border bg-accent-soft px-s4 py-s3 text-body text-accent"
          >
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-body text-ink-muted">Loading tasks...</p>
        ) : (
          <div className="grid grid-cols-1 gap-s4 md:grid-cols-3">
            {COLUMNS.map((col) => {
              const Icon = col.icon;
              const colTasks = filteredTasks.filter((t) => t.status === col.value);

              return (
                <section
                  key={col.value}
                  aria-label={col.label}
                  className="flex flex-col rounded-xl border border-border bg-surface-muted p-s4"
                >
                  <div className="mb-s3 flex items-center justify-between">
                    <div className="flex items-center gap-s2">
                      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                      <h2 className="text-h2 text-ink">{col.label}</h2>
                    </div>
                    <span className="rounded-full bg-surface px-s2 py-s1 text-xs font-semibold text-ink-muted">
                      {colTasks.length}
                    </span>
                  </div>

                  {colTasks.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border bg-surface px-s3 py-s5 text-center text-body text-ink-muted">
                      No tasks in {col.label}
                    </p>
                  ) : (
                    <ul className="space-y-s3">
                      {colTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          onStatusChange={(id, status) => void handleStatusChange(id, status)}
                          onView={openView}
                          onEdit={openEdit}
                          onDelete={(id) => void handleDelete(id)}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      <TaskDrawer
        mode={drawerMode}
        task={selectedTask}
        submitting={submitting}
        serverError={drawerError}
        onClose={closeDrawer}
        onSave={handleSave}
        onDelete={handleDelete}
        onEdit={openEdit}
      />
    </div>
  );
}
