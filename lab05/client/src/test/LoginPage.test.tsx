import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import { LoginPage } from '../pages/LoginPage';

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  fetchMe: vi.fn(),
  logout: vi.fn(),
}));

describe('US-02 LoginPage', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('AC1: submits valid credentials and role and invokes onLoginSuccess', async () => {
    const onLoginSuccess = vi.fn();
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'tok-123',
      user: {
        id: 2,
        email: 'member@example.com',
        name: 'Bob Member',
        role: 'member',
      },
    });

    render(<LoginPage onLoginSuccess={onLoginSuccess} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'member@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password456' },
    });
    fireEvent.change(screen.getByLabelText('Role'), {
      target: { value: 'member' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log In' }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith(
        'member@example.com',
        'password456',
        'member'
      );
      expect(onLoginSuccess).toHaveBeenCalledWith('tok-123', {
        id: 2,
        email: 'member@example.com',
        name: 'Bob Member',
        role: 'member',
      });
    });
  });

  it('AC2: shows field error when email is empty without calling login API', async () => {
    const onLoginSuccess = vi.fn();
    render(<LoginPage onLoginSuccess={onLoginSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'Log In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email is required');
    });
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('AC2: shows field error when password is empty without calling login API', async () => {
    const onLoginSuccess = vi.fn();
    render(<LoginPage onLoginSuccess={onLoginSuccess} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'leader@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Password is required');
    });
    expect(authApi.login).not.toHaveBeenCalled();
  });

  it('AC2: displays "Invalid email or password" when login fails', async () => {
    const onLoginSuccess = vi.fn();
    vi.mocked(authApi.login).mockRejectedValue(
      new Error('Invalid email or password')
    );

    render(<LoginPage onLoginSuccess={onLoginSuccess} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'leader@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrong-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Invalid email or password'
      );
    });
    expect(onLoginSuccess).not.toHaveBeenCalled();
  });
});
