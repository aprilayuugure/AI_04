import { STATUS_ORDER, type Task, type TaskStatus } from "./types";

const STORAGE_KEY = "team-board-tasks";

function isValidStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && STATUS_ORDER.includes(value as TaskStatus);
}

function isValidTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  const hasValidAssignee =
    record.assignee === undefined || typeof record.assignee === "string";

  return (
    typeof record.id === "string" &&
    record.id.trim().length > 0 &&
    typeof record.title === "string" &&
    record.title.trim().length > 0 &&
    isValidStatus(record.status) &&
    typeof record.createdAt === "string" &&
    hasValidAssignee
  );
}

/**
 * Loads tasks from localStorage. Returns an empty array if storage is empty,
 * unreadable, or contains invalid JSON / unexpected data.
 */
export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isValidTask);
  } catch {
    return [];
  }
}

/**
 * Saves the task list to localStorage, ignoring storage quota or access errors.
 */
export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage errors (e.g. private browsing or full quota).
  }
}
