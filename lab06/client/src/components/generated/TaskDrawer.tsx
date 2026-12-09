import { FormEvent, useEffect, useState } from 'react';
import { CalendarDays, Pencil, Trash2, X } from 'lucide-react';
import type { Task, TaskPayload, TaskPriority, TaskStatus } from '../../api/tasks';
import { getInitials, isTaskOverdue } from './TaskCard';

export type DrawerMode = 'view' | 'create' | 'edit' | null;

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

interface TaskDrawerProps {
  mode: DrawerMode;
  task: Task | null;
  submitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSave: (payload: TaskPayload, id?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onEdit: (task: Task) => void;
}

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-s3 py-s2 text-body text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-soft';

export function TaskDrawer({
  mode,
  task,
  submitting,
  serverError,
  onClose,
  onSave,
  onDelete,
  onEdit,
}: TaskDrawerProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'create') {
      setTitle('');
      setDescription('');
      setStatus('todo');
      setAssignee('');
      setPriority('medium');
      setDueDate('');
      setFormError(null);
    } else if (mode === 'edit' && task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setAssignee(task.assignee);
      setPriority(task.priority);
      setDueDate(task.dueDate);
      setFormError(null);
    }
  }, [mode, task]);

  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, submitting, onClose]);

  if (!mode) return null;

  const isForm = mode === 'create' || mode === 'edit';
  const heading =
    mode === 'create' ? 'New Task' : mode === 'edit' ? 'Edit Task' : 'Task Details';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Title is required');
      return;
    }
    if (!description.trim()) {
      setFormError('Description is required');
      return;
    }
    if (!assignee.trim()) {
      setFormError('Assignee is required');
      return;
    }
    if (!dueDate) {
      setFormError('Due date is required');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      setFormError('Due date must be in YYYY-MM-DD format');
      return;
    }

    await onSave(
      {
        title: title.trim(),
        description: description.trim(),
        status,
        assignee: assignee.trim(),
        priority,
        dueDate,
      },
      mode === 'edit' ? task?.id : undefined,
    );
  };

  const activeError = formError ?? serverError;

  return (
    <div className="fixed inset-0 z-40">
      <div
        className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-heading"
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-s6 py-s4">
          <h2 id="drawer-heading" className="text-h2 text-ink">
            {heading}
          </h2>
          <button
            type="button"
            autoFocus={mode === 'view'}
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-s1 text-ink-muted transition hover:bg-surface-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {!isForm && task && (
          <div className="flex-1 overflow-y-auto px-s6 py-s5">
            <div className="space-y-s5">
              <div>
                <h3 className="text-h2 text-ink">{task.title}</h3>
                <p className="mt-s2 whitespace-pre-line text-body text-ink-muted">
                  {task.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-s4 rounded-xl bg-surface-muted p-s4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    Assignee
                  </p>
                  <p className="mt-s1 inline-flex items-center gap-s2 text-body font-medium text-ink">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-surface">
                      {getInitials(task.assignee)}
                    </span>
                    {task.assignee}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    Priority
                  </p>
                  <p className="mt-s1 text-body font-medium text-ink">
                    {PRIORITY_OPTIONS.find((p) => p.value === task.priority)?.label}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    Status
                  </p>
                  <p className="mt-s1 text-body font-medium text-ink">
                    {STATUS_OPTIONS.find((s) => s.value === task.status)?.label}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    Due Date
                  </p>
                  <p
                    className={`mt-s1 inline-flex items-center gap-s1 text-body font-medium ${
                      isTaskOverdue(task) ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    {task.dueDate}
                    {isTaskOverdue(task) && ' · Overdue'}
                  </p>
                </div>
              </div>

              <div className="flex gap-s2 border-t border-border pt-s4">
                <button
                  type="button"
                  onClick={() => void onDelete(task.id)}
                  className="inline-flex flex-1 items-center justify-center gap-s1 rounded-lg border border-border px-s4 py-s2 text-body font-medium text-ink-muted transition hover:bg-accent-soft hover:text-accent focus:outline-none focus:ring-2 focus:ring-primary-soft"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  className="inline-flex flex-1 items-center justify-center gap-s1 rounded-lg bg-primary px-s4 py-s2 text-body font-semibold text-surface transition hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary-soft"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit
                </button>
              </div>
            </div>
          </div>
        )}

        {isForm && (
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex-1 overflow-y-auto px-s6 py-s5">
            <div className="space-y-s4">
              {activeError && (
                <div
                  role="alert"
                  className="rounded-lg border border-border bg-accent-soft px-s3 py-s2 text-body text-accent"
                >
                  {activeError}
                </div>
              )}

              <div>
                <label htmlFor="task-title" className="mb-s1 block text-xs font-medium text-ink-muted">
                  Title *
                </label>
                <input
                  id="task-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Design database schema"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="task-description"
                  className="mb-s1 block text-xs font-medium text-ink-muted"
                >
                  Description *
                </label>
                <textarea
                  id="task-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe the task..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid grid-cols-1 gap-s4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-assignee"
                    className="mb-s1 block text-xs font-medium text-ink-muted"
                  >
                    Assignee *
                  </label>
                  <input
                    id="task-assignee"
                    type="text"
                    value={assignee}
                    onChange={(e) => setAssignee(e.target.value)}
                    placeholder="e.g. Alice"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="task-due"
                    className="mb-s1 block text-xs font-medium text-ink-muted"
                  >
                    Due Date *
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="task-priority"
                    className="mb-s1 block text-xs font-medium text-ink-muted"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className={inputClass}
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="task-status"
                    className="mb-s1 block text-xs font-medium text-ink-muted"
                  >
                    Status
                  </label>
                  <select
                    id="task-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className={inputClass}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-s2 border-t border-border pt-s4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-border px-s4 py-s2 text-body font-medium text-ink-muted transition hover:bg-surface-muted focus:outline-none focus:ring-2 focus:ring-primary-soft"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-primary px-s4 py-s2 text-body font-semibold text-surface transition hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary-soft disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : mode === 'edit'
                      ? 'Save Changes'
                      : 'Create Task'}
                </button>
              </div>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
