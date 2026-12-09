import { z } from 'zod';

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;

export const createTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Title is required')
      .max(120, 'Title must be at most 120 characters'),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(2000, 'Description must be at most 2000 characters'),
    status: z.enum(TASK_STATUSES).default('todo'),
    assignee: z
      .string()
      .trim()
      .min(1, 'Assignee is required')
      .max(80, 'Assignee must be at most 80 characters'),
    priority: z.enum(TASK_PRIORITIES).default('medium'),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format'),
  })
  .strict();

export const updateTaskSchema = createTaskSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required',
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
