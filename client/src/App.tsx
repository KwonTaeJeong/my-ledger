import { useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './api/client';
import type { UserDto } from './api/types';
import { AuthScreen } from './components/AuthScreen';
import { Dashboard } from './components/Dashboard';

export default function App() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api.auth
      .me()
      .then((me) => setUser(me))
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        서버 연결 확인 중...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={setUser} />;
  }

  return (
    <Dashboard
      user={user}
      onLogout={() => {
        setStoredToken(null);
        setUser(null);
      }}
    />
  );
}
