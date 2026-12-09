import { AlertTriangle, CalendarDays, Pencil, Trash2 } from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '../../api/tasks';

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
];

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: 'bg-surface-muted text-ink-muted border-border',
  medium: 'bg-primary-soft text-primary border-border',
  high: 'bg-accent-soft text-accent border-border',
};

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isTaskOverdue(task: Task): boolean {
  if (task.status === 'done') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) return false;
  return task.dueDate < getLocalTodayIso();
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: number, status: TaskStatus) => void;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
}

export function TaskCard({
  task,
  onStatusChange,
  onView,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task);

  return (
    <li className="rounded-xl border border-border bg-surface p-s4 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-s3">
        <button
          type="button"
          onClick={() => onView(task)}
          aria-label={`View details for ${task.title}`}
          className="rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <h3 className="text-body font-semibold text-ink">{task.title}</h3>
        </button>
        <span
          className={`shrink-0 rounded-full border px-s2 py-s1 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
        >
          {PRIORITY_LABELS[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="mt-s2 line-clamp-2 text-body text-ink-muted">{task.description}</p>
      )}

      <div className="mt-s3 flex flex-wrap items-center gap-s2 text-xs">
        <span className="inline-flex items-center gap-s1 rounded-full bg-primary-soft px-s2 py-s1 font-medium text-primary">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-surface">
            {getInitials(task.assignee)}
          </span>
          {task.assignee}
        </span>

        <span
          className={`inline-flex items-center gap-s1 rounded-full px-s2 py-s1 font-medium ${
            overdue ? 'bg-accent-soft text-accent' : 'bg-surface-muted text-ink-muted'
          }`}
        >
          {overdue && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
          <CalendarDays className="h-3 w-3" aria-hidden="true" />
          {task.dueDate}
          {overdue && ' · Overdue'}
        </span>
      </div>

      <div className="mt-s3 flex items-center justify-between gap-s2 border-t border-border pt-s3">
        <select
          aria-label={`Status for ${task.title}`}
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
          className="cursor-pointer rounded-md border border-border bg-surface-muted px-s2 py-s1 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-soft"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-s1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="inline-flex items-center gap-s1 rounded-md px-s2 py-s1 text-xs font-medium text-ink-muted transition hover:bg-surface-muted hover:text-ink focus:outline-none focus:ring-2 focus:ring-primary-soft"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="inline-flex items-center gap-s1 rounded-md px-s2 py-s1 text-xs font-medium text-ink-muted transition hover:bg-accent-soft hover:text-accent focus:outline-none focus:ring-2 focus:ring-primary-soft"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}
