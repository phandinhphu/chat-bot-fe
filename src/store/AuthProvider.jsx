import { useState, useEffect, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import * as authApi from '../api/authApi';

const getInitialAuthState = () => {
  try {
    const token = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (token) {
      return {
        isAuthenticated: true,
        user: storedUser ? JSON.parse(storedUser) : null,
      };
    }
  } catch (err) {
    console.error('Failed to restore auth session:', err);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
  return { isAuthenticated: false, user: null };
};

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(getInitialAuthState);

  const login = useCallback((authData) => {
    const data = authData?.data || authData;
    const { accessToken, refreshToken, username, email } = data;

    if (accessToken) {
      localStorage.setItem('accessToken', accessToken);
    }
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
    }

    const userData = { username: username || '', email: email || '' };
    localStorage.setItem('user', JSON.stringify(userData));

    setAuthState({ isAuthenticated: true, user: userData });
  }, []);

  const logout = useCallback(async () => {
    const storedRefreshToken = localStorage.getItem('refreshToken');
    // Inform backend to invalidate the refresh token (fire-and-forget)
    if (storedRefreshToken) {
      authApi.logout({ refreshToken: storedRefreshToken }).catch(() => {
        // Ignore errors — we still proceed with local cleanup
      });
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setAuthState({ isAuthenticated: false, user: null });
  }, []);

  useEffect(() => {
    const handleForceLogout = () => {
      logout();
    };

    window.addEventListener('auth:logout', handleForceLogout);
    return () => {
      window.removeEventListener('auth:logout', handleForceLogout);
    };
  }, [logout]);

  return (
    <AuthContext.Provider
      value={{
        user: authState.user,
        isAuthenticated: authState.isAuthenticated,
        isLoading: false,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
