export type TaskStatus = "todo" | "doing" | "done";

export interface Task {
  id: string;
  title: string;
  assignee?: string;
  status: TaskStatus;
  createdAt: string;
}

export const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "doing", label: "Doing" },
  { status: "done", label: "Done" },
];

export const STATUS_ORDER: TaskStatus[] = ["todo", "doing", "done"];
