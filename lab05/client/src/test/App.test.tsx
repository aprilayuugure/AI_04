import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import * as tasksApi from '../api/tasks';
import { App } from '../App';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  fetchMe: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('../api/tasks', () => ({
  fetchTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
}));

describe('US-02 App session persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(tasksApi.fetchTasks).mockResolvedValue([]);
    vi.mocked(authApi.logout).mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders LoginPage when no token is stored', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: 'Log In' })).toBeInTheDocument();
    expect(authApi.fetchMe).not.toHaveBeenCalled();
  });

  it('AC1: restores session from localStorage on reload and allows logging out', async () => {
    localStorage.setItem('team_board_token', 'saved-token');
    vi.mocked(authApi.fetchMe).mockResolvedValue({
      user: {
        id: 1,
        email: 'leader@example.com',
        name: 'Alice Leader',
        role: 'leader',
      },
    });

    render(<App />);

    expect(
      await screen.findByRole('heading', { name: 'Team Task Board' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Alice Leader/)).toBeInTheDocument();
    expect(screen.getByText(/Team Leader/)).toBeInTheDocument();
    expect(authApi.fetchMe).toHaveBeenCalledWith('saved-token');

    fireEvent.click(screen.getByRole('button', { name: 'Log Out' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Log In' })).toBeInTheDocument();
    });
    expect(localStorage.getItem('team_board_token')).toBeNull();
    expect(authApi.logout).toHaveBeenCalledWith('saved-token');
  });

  it('clears invalid stored token and shows LoginPage when fetchMe rejects', async () => {
    localStorage.setItem('team_board_token', 'expired-token');
    vi.mocked(authApi.fetchMe).mockRejectedValue(new Error('Unauthorized'));

    render(<App />);

    expect(
      await screen.findByRole('button', { name: 'Log In' })
    ).toBeInTheDocument();
    expect(localStorage.getItem('team_board_token')).toBeNull();
  });
});
