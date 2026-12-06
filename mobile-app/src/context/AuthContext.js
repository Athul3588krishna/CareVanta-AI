import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

const TOKEN_KEY = 'carevanta_token';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [caretakerProfile, setCaretakerProfile] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    try {
      const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        setLoading(false);
        return;
      }

      setToken(savedToken);
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setCaretakerProfile(res.data.caretakerProfile || null);
      connectSocket(savedToken);
    } catch {
      await AsyncStorage.removeItem(TOKEN_KEY);
      setToken(null);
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
    const { token: newToken, user: loggedUser } = res.data;
    await AsyncStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedUser);
    connectSocket(newToken);

    if (loggedUser.role === 'caretaker') {
      const meRes = await api.get('/auth/me');
      setCaretakerProfile(meRes.data.caretakerProfile || null);
    }
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token: newToken, user: createdUser } = res.data;
    await AsyncStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(createdUser);
    connectSocket(newToken);
    return createdUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    disconnectSocket();
    setToken(null);
    setUser(null);
    setCaretakerProfile(null);
  };

  const refreshProfile = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    setCaretakerProfile(res.data.caretakerProfile || null);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        caretakerProfile,
        token,
        loading,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
