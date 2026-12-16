import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';

const THEME_STORAGE_KEY = 'nivorawatt.theme';
const ThemeContext = createContext(null);

// Storage
function loadSavedTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
      ?? window.localStorage.getItem('nevora-watt.theme')
      ?? window.localStorage.getItem('campuswatt.theme');
    if (savedTheme === 'light') return 'light';
    return 'dark';
  } catch {
    return 'dark';
  }
}

function saveTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    return;
  }
}

function applyThemeToPage(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  const themeColorTag = document.querySelector('meta[name="theme-color"]');
  if (themeColorTag) {
    const pageColor = getComputedStyle(root).getPropertyValue('--bg-primary').trim();
    themeColorTag.setAttribute('content', pageColor);
  }
}

// Provider
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(loadSavedTheme);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const switching = root.dataset.theme !== theme;
    if (switching) root.setAttribute('data-switching-theme', '');
    applyThemeToPage(theme);
    saveTheme(theme);
    if (!switching) return undefined;

    let paint = requestAnimationFrame(() => {
      paint = requestAnimationFrame(() => root.removeAttribute('data-switching-theme'));
    });
    return () => {
      cancelAnimationFrame(paint);
      root.removeAttribute('data-switching-theme');
    };
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
