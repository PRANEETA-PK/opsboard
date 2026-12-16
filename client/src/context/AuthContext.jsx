import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = 'opsboard_token';
const USER_STORAGE_KEY = 'opsboard_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        setInitializing(false);
        return;
      }
      try {
        const res = await apiClient.get('/auth/me');
        if (active && res.data?.data?.user) {
          setUser(res.data.data.user);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data.data.user));
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(
    async (credentials) => {
      const res = await apiClient.post('/auth/login', credentials);
      const { token: nextToken, user: nextUser } = res.data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await apiClient.post('/auth/register', payload);
      const { token: nextToken, user: nextUser } = res.data.data;
      persistSession(nextToken, nextUser);
      return nextUser;
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        initializing,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
