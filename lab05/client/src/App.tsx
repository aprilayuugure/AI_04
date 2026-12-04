import { useEffect, useState } from 'react';
import { AuthUser, fetchMe, logout } from './api/auth';
import { LoginPage } from './pages/LoginPage';
import { TasksPage } from './pages/TasksPage';

const TOKEN_STORAGE_KEY = 'team_board_token';

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  );

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;
    fetchMe(token)
      .then((data) => {
        if (!cancelled) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          setToken(null);
          setUser(null);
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
    // Verify persisted token on initial mount only; login sets user directly.
  }, []);

  const handleLoginSuccess = (newToken: string, loggedInUser: AuthUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    const currentToken = token;
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    if (currentToken) {
      try {
        await logout(currentToken);
      } catch {
        // Ignore network errors on logout
      }
    }
  };

  if (checkingSession) {
    return (
      <div className="page">
        <p className="muted">Loading session...</p>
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
          <button type="button" className="btn" onClick={() => void handleLogout()}>
            Log Out
          </button>
        </div>
      </header>
      <TasksPage />
    </>
  );
}

export default App;
