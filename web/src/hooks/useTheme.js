import { useSyncExternalStore } from 'react';

// index.html applies the stored/system theme before first paint; this module keeps it in sync
const STORAGE_KEY = 'hr-directory:theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

function storedTheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function getTheme() {
  return document.documentElement.dataset.theme || storedTheme() || (darkQuery.matches ? 'dark' : 'light');
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage unavailable (private mode): the choice lasts for this visit only
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify) {
  listeners.add(notify);
  // Until the user picks a theme, follow the operating system's setting live
  const onSystemChange = () => {
    if (!storedTheme()) {
      document.documentElement.dataset.theme = darkQuery.matches ? 'dark' : 'light';
      notify();
    }
  };
  darkQuery.addEventListener('change', onSystemChange);
  return () => {
    listeners.delete(notify);
    darkQuery.removeEventListener('change', onSystemChange);
  };
}

/** Current theme ('light' | 'dark') and a setter that remembers the choice. */
export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme);
  return [theme, setTheme];
}
