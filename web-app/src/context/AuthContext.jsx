import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);
const TOKEN_KEY = 'carevanta_web_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [caretakerProfile, setCaretakerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setCaretakerProfile(res.data.caretakerProfile || null);
      connectSocket(token);
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setCaretakerProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    return () => disconnectSocket();
  }, [loadSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: loggedUser } = res.data;
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedUser);
    connectSocket(token);

    if (loggedUser.role === 'caretaker') {
      const meRes = await api.get('/auth/me');
      setCaretakerProfile(meRes.data.caretakerProfile || null);
    }
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token, user: createdUser } = res.data;
    localStorage.setItem(TOKEN_KEY, token);
    setUser(createdUser);
    connectSocket(token);
    return createdUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem(TOKEN_KEY);
    disconnectSocket();
    setUser(null);
    setCaretakerProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, caretakerProfile, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
