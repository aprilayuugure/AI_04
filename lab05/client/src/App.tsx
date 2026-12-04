import { useEffect, useState } from 'react';
import { ApiError, AuthUser, fetchMe, logout } from './api/auth';
import { LoginPage } from './pages/LoginPage';
import { TasksPage } from './pages/TasksPage';

const TOKEN_STORAGE_KEY = 'team_board_token';

function isUnauthorizedError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.status === 401;
  }
  return err instanceof Error && err.message === 'Unauthorized';
}

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [verifyAttempt, setVerifyAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!token || user) {
      return;
    }

    let cancelled = false;
    setCheckingSession(true);
    setSessionError(null);

    fetchMe(token)
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isUnauthorizedError(err)) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
        } else {
          setSessionError(
            err instanceof Error ? err.message : 'Failed to verify session'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // Verify persisted token on initial mount or explicit retry; login sets user directly.
  }, [verifyAttempt]);

  const handleLoginSuccess = (newToken: string, loggedInUser: AuthUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(loggedInUser);
    setSessionError(null);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    const currentToken = token;
    setLoggingOut(true);
    try {
      if (currentToken) {
        await logout(currentToken);
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setToken(null);
      setUser(null);
      setSessionError(null);
      setLoggingOut(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="page">
        <p className="muted">Loading session...</p>
      </div>
    );
  }

  if (sessionError && token && !user) {
    return (
      <div className="auth-page">
        <section className="panel auth-card">
          <h1>Team Task Board</h1>
          <div className="alert error" role="alert">
            {sessionError}
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn primary"
              onClick={() => setVerifyAttempt((n) => n + 1)}
            >
              Retry
            </button>
            <button
              type="button"
              className="btn"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
            >
              {loggingOut ? 'Logging out...' : 'Log Out'}
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <>
      <header className="session-bar">
        <div className="session-bar-inner">
          <span className="session-user">
            Signed in as <strong>{user.name}</strong>{' '}
            <span className={`role-badge role-${user.role}`}>
              {user.role === 'leader' ? 'Team Leader' : 'Team Member'}
            </span>
          </span>
          <button
            type="button"
            className="btn"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
          >
            {loggingOut ? 'Logging out...' : 'Log Out'}
          </button>
        </div>
      </header>
      <TasksPage />
    </>
  );
}

export default App;
