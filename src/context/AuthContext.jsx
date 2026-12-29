import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [loading, setLoading] = useState(true);
  const [pendingSwapCount, setPendingSwapCount] = useState(0);
  const [dbStatus, setDbStatus] = useState({ checked: false, apiReachable: true, connected: true, error: null });

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Express API server returned non-JSON response');
      }
      const data = await res.json();
      const connected = Boolean(data?.database?.connected);
      setDbStatus({
        checked: true,
        apiReachable: true,
        connected,
        error: connected ? null : data?.database?.error || 'MongoDB Online is not connected yet.'
      });
      return connected;
    } catch {
      setDbStatus({
        checked: true,
        apiReachable: false,
        connected: false,
        error: 'Unable to reach Express API server. Run "npm run dev" and open http://localhost:3000.'
      });
      return false;
    }
  }, []);

  const refreshSwapCount = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const stats = await apiRequest('/api/swaps/stats');
      setPendingSwapCount(stats?.pendingIncoming || 0);
    } catch {
      // Ignore transient errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('token');
    if (!activeToken) {
      setUser(null);
      setPendingSwapCount(0);
      setLoading(false);
      return null;
    }

    try {
      const userData = await apiRequest('/api/auth/me');
      setUser(userData);
      setPendingSwapCount(userData?.stats?.pendingIncomingCount || 0);
      return userData;
    } catch (err) {
      if (err.status === 401 || err.status === 404) {
        localStorage.removeItem('token');
        setToken('');
        setUser(null);
        setPendingSwapCount(0);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setUser(null);
      setPendingSwapCount(0);
      setLoading(false);
    }
  }, [token, refreshUser]);

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password, location) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, location })
    });
    localStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const updateProfile = async (payload) => {
    const data = await apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    if (data.token) {
      localStorage.setItem('token', data.token);
      setToken(data.token);
    }
    setUser((prev) => ({ ...(prev || {}), ...data.user }));
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken('');
    setUser(null);
    setPendingSwapCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        dbStatus,
        pendingSwapCount,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
        refreshSwapCount,
        checkHealth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
