import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as tasksApi from '../api/tasks';
import { isTaskOverdue } from '../components/generated/TaskCard';
import { TasksPage } from '../pages/TasksPage';

vi.mock('../api/tasks', () => ({
  fetchTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));

const MOCK_TASKS: tasksApi.Task[] = [
  {
    id: 1,
    title: 'Design schema',
    description: 'Create Prisma models',
    status: 'todo',
    assignee: 'Alice',
    priority: 'high',
    dueDate: '2026-12-10',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 2,
    title: 'Write API routes',
    description: 'Implement Express router',
    status: 'in_progress',
    assignee: 'Bob',
    priority: 'medium',
    dueDate: '2026-12-12',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

describe('TasksPage', () => {
  beforeEach(() => {
    vi.mocked(tasksApi.fetchTasks).mockResolvedValue(MOCK_TASKS);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('renders loaded tasks', async () => {
    render(<TasksPage />);

    expect(await screen.findByText('Design schema')).toBeInTheDocument();
    expect(screen.getByText('Write API routes')).toBeInTheDocument();
    expect(screen.getByText(/Tasks \(2\)/)).toBeInTheDocument();
  });

  it('shows validation error when submitting with an empty title', async () => {
    render(<TasksPage />);
    await screen.findByText('Design schema');

    fireEvent.click(screen.getByRole('button', { name: 'New Task' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    });
    expect(tasksApi.createTask).not.toHaveBeenCalled();
  });

  it('Bug 1: isTaskOverdue uses local date instead of UTC date', () => {
    vi.useFakeTimers();
    try {
      // 2026-12-10 01:00+07:00 is 2026-12-09 18:00 UTC
      vi.setSystemTime(new Date('2026-12-10T01:00:00+07:00'));

      const task: tasksApi.Task = { ...MOCK_TASKS[0], dueDate: '2026-12-09', status: 'todo' };
      expect(isTaskOverdue(task)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Bug 2: resets assigneeFilter when the filtered assignee has no tasks left', async () => {
    vi.mocked(tasksApi.deleteTask).mockResolvedValue();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<TasksPage />);
    await screen.findByText('Write API routes');

    fireEvent.change(screen.getByLabelText('Assignee'), { target: { value: 'Bob' } });
    expect(screen.queryByText('Design schema')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(screen.getByText('Design schema')).toBeInTheDocument();
    });
  });

  it('Bug 3: ignores Escape key while drawer submission is in flight', async () => {
    let resolveSave!: (task: tasksApi.Task) => void;
    vi.mocked(tasksApi.createTask).mockImplementation(
      () => new Promise<tasksApi.Task>((resolve) => { resolveSave = resolve; }),
    );

    render(<TasksPage />);
    await screen.findByText('Design schema');

    fireEvent.click(screen.getByRole('button', { name: 'New Task' }));
    fireEvent.change(screen.getByLabelText('Title *'), { target: { value: 'New' } });
    fireEvent.change(screen.getByLabelText('Description *'), { target: { value: 'Desc' } });
    fireEvent.change(screen.getByLabelText('Assignee *'), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText('Due Date *'), { target: { value: '2026-12-20' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));

    await screen.findByRole('button', { name: 'Saving...' });
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    resolveSave({ ...MOCK_TASKS[0], id: 3, title: 'New' });
  });

  it('Bug 4: isTaskOverdue returns false when dueDate is empty or malformed', () => {
    const emptyDue: tasksApi.Task = { ...MOCK_TASKS[0], dueDate: '', status: 'todo' };
    expect(isTaskOverdue(emptyDue)).toBe(false);
  });

  it('Bug 5: TaskDrawer validates YYYY-MM-DD format before calling createTask', async () => {
    render(<TasksPage />);
    await screen.findByText('Design schema');

    fireEvent.click(screen.getByRole('button', { name: 'New Task' }));
    fireEvent.change(screen.getByLabelText('Title *'), { target: { value: 'Check date' } });
    fireEvent.change(screen.getByLabelText('Description *'), { target: { value: 'Desc' } });
    fireEvent.change(screen.getByLabelText('Assignee *'), { target: { value: 'Alice' } });
    fireEvent.change(screen.getByLabelText('Due Date *'), { target: { value: '20260-12-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Task' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Due date must be in YYYY-MM-DD format');
    });
    expect(tasksApi.createTask).not.toHaveBeenCalled();
  });
});
