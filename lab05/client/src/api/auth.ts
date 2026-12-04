export type UserRole = 'leader' | 'member';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

interface ApiErrorBody {
  error?: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as ApiErrorBody;
      if (data.error) message = data.error;
    } catch {
      // Ignore JSON parse errors
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export async function login(
  email: string,
  password: string,
  role: UserRole
): Promise<LoginResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  return handleResponse<LoginResponse>(res);
}

export async function fetchMe(token: string): Promise<{ user: AuthUser }> {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleResponse<{ user: AuthUser }>(res);
}

export async function logout(token: string): Promise<void> {
  const res = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  await handleResponse<{ ok: boolean }>(res);
}
