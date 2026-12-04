import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as tasksApi from '../api/tasks';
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
});
