import { useEffect, useMemo, useState } from 'react';
import { getCurrentUser, loginUser, logoutUser, registerUser } from '../services/authService';
import { AuthContext } from './auth-context';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const isAuthenticated = status === 'authenticated';

  useEffect(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    getCurrentUser()
      .then(({ user: currentUser }) => {
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch(() => setStatus('anonymous'));
  }, []);

  useEffect(() => {
    const clearExpiredSession = () => {
      setUser(null);
      setStatus('anonymous');
    };
    window.addEventListener('auth:expired', clearExpiredSession);
    return () => window.removeEventListener('auth:expired', clearExpiredSession);
  }, []);

  const login = async (payload) => {
    const data = await loginUser(payload);
    setUser(data.user);
    setStatus('authenticated');
    return data;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    setUser(data.user);
    setStatus('authenticated');
    return data;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } finally {
      setStatus('anonymous');
      setUser(null);
    }
  };

  const clearAuth = () => {
    setUser(null);
    setStatus('anonymous');
  };

  const value = useMemo(
    () => ({ user, status, isAuthenticated, login, register, logout, clearAuth }),
    [user, status, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
