import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { settingsApi } from '../api/endpoints.js';
import { useInterval } from '../hooks/useInterval.js';
import { DEFAULT_SETTINGS } from '../utils/constants.js';
import { useAuth } from './AuthContext.jsx';

const SettingsContext = createContext(null);

function equalSettings(left, right) {
  return Boolean(left && right && Object.keys(DEFAULT_SETTINGS).every((key) => left[key] === right[key]));
}

export function SettingsProvider({ children }) {
  const { isAdmin } = useAuth();
  const [current, setCurrent] = useState(null);
  const [error, setError] = useState(null);
  const requestVersion = useRef(0);
  const pendingWrite = useRef(null);
  const settings = current?.settings ?? DEFAULT_SETTINGS;
  const defaults = current?.defaults ?? DEFAULT_SETTINGS;

  const applySettings = useCallback((data) => {
    setCurrent((previous) => {
      if (equalSettings(previous?.settings, data.settings) && equalSettings(previous.defaults, data.defaults)) {
        return previous;
      }
      return data;
    });
    setError(null);
  }, []);

  const reload = useCallback(async () => {
    if (pendingWrite.current !== null) return;
    const version = ++requestVersion.current;
    try {
      const data = await settingsApi.get();
      if (version === requestVersion.current) applySettings(data);
    } catch (failure) {
      if (version === requestVersion.current) setError(failure.message);
    }
  }, [applySettings]);

  useEffect(() => {
    reload();
    return () => {
      requestVersion.current += 1;
      pendingWrite.current = null;
    };
  }, [reload]);

  useInterval(() => {
    if (document.visibilityState === 'visible') reload();
  }, settings.refreshSeconds * 1000);

  const save = useCallback(async (request) => {
    if (!isAdmin || pendingWrite.current !== null) return false;
    const version = ++requestVersion.current;
    pendingWrite.current = version;
    try {
      const data = await request();
      if (version !== requestVersion.current) return false;
      applySettings(data);
      return true;
    } finally {
      if (pendingWrite.current === version) pendingWrite.current = null;
    }
  }, [applySettings, isAdmin]);

  const updateSettings = useCallback((changes) => save(() => settingsApi.update(changes)), [save]);
  const resetSettings = useCallback(() => save(settingsApi.reset), [save]);
  const value = useMemo(() => ({
    ...settings,
    settings,
    defaults,
    updateSettings,
    resetSettings,
    reload,
    isDefault: equalSettings(settings, defaults),
    loading: !current && !error,
    error,
  }), [current, defaults, error, reload, resetSettings, settings, updateSettings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside <SettingsProvider>');
  return context;
}
