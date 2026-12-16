import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/endpoints.js';
import { setSessionExpiredHandler } from '../api/client.js';
import { clearToken, readToken, readTokenExpiryMs, saveToken } from '../api/tokenStorage.js';
import { useToast } from '../hooks/useToast.js';

const AuthContext = createContext(null);
const MAX_TIMER_MS = 2147483647;

// Provider
export function AuthProvider({ children }) {
  const toast = useToast();
  const [session, setSession] = useState(null);
  const role = session?.role ?? null;
  const [loading, setLoading] = useState(() => Boolean(readToken()));
  const sessionVersion = useRef(0);

  // Actions
  const logout = useCallback(() => {
    sessionVersion.current += 1;
    clearToken();
    setSession(null);
    setLoading(false);
  }, []);

  const applySession = useCallback(({ token, role: nextRole }, version) => {
    if (version !== sessionVersion.current) throw new Error('Your session changed. Try again.');
    sessionVersion.current += 1;
    saveToken(token);
    setSession({ token, role: nextRole });
    setLoading(false);
  }, []);

  const enableAdmin = useCallback(async (accessCode) => {
    const version = sessionVersion.current;
    const nextSession = await authApi.enableAdmin(accessCode);
    if (nextSession.role !== 'admin') throw new Error('Admin access could not be enabled.');
    applySession(nextSession, version);
  }, [applySession]);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const version = sessionVersion.current;
    const nextSession = await authApi.changePassword(currentPassword, newPassword);
    applySession(nextSession, version);
  }, [applySession]);

  const expireSession = useCallback(() => {
    if (!readToken()) return;
    logout();
    toast.info('Session expired. View-only access is active.');
  }, [logout, toast]);

  // Saved token check
  useEffect(() => {
    const token = readToken();
    if (!token) return undefined;
    const version = sessionVersion.current;
    let active = true;
    const isCurrent = () => active && version === sessionVersion.current;
    authApi
      .me()
      .then(({ role: savedRole }) => isCurrent() && setSession({ token, role: savedRole }))
      .catch(() => {
        if (!isCurrent()) return;
        clearToken();
        setSession(null);
      })
      .finally(() => isCurrent() && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Expiry handling
  useEffect(() => {
    setSessionExpiredHandler(expireSession);
    return () => setSessionExpiredHandler(null);
  }, [expireSession]);

  useEffect(() => {
    if (!session) return undefined;
    const { token } = session;
    const expiryMs = readTokenExpiryMs(token);
    if (!expiryMs) return undefined;
    let timer;
    const checkExpiry = () => {
      if (readToken() !== token) return;
      const remaining = expiryMs - Date.now();
      if (remaining <= 0) {
        expireSession();
      } else {
        timer = setTimeout(checkExpiry, Math.min(remaining, MAX_TIMER_MS));
      }
    };
    checkExpiry();
    return () => clearTimeout(timer);
  }, [session, expireSession]);

  const value = useMemo(() => ({
    isAuthenticated: role === 'admin' || role === 'viewer',
    isAdmin: role === 'admin',
    role,
    loading,
    enableAdmin,
    changePassword,
    logout,
  }), [role, loading, enableAdmin, changePassword, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
