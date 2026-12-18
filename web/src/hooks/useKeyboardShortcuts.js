import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const STORAGE_KEY = 'hr-directory:shortcuts';

function readEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

// Keys typed into a field, or while a dialog/menu is open, are never treated as shortcuts
function shouldIgnore(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
    return true;
  }
  const target = event.target;
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) {
    return true;
  }
  return Boolean(document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]'));
}

/**
 * Directory shortcuts: "/" focuses search, "n" adds an employee, "?" lists the shortcuts.
 * They are single-character keys, so WCAG 2.1.4 requires a way to turn them off: `enabled`
 * is a user setting remembered in localStorage.
 */
export default function useKeyboardShortcuts(onShowHelp) {
  const [enabled, setEnabledState] = useState(readEnabled);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const setEnabled = (value) => {
    setEnabledState(value);
    try {
      localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
    } catch {
      // Storage unavailable (private mode): the setting lasts for this visit only
    }
  };

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (shouldIgnore(event)) {
        return;
      }
      if (event.key === '?') {
        event.preventDefault();
        onShowHelp();
      } else if (event.key === '/') {
        const searchInput = document.getElementById('employee-search');
        if (searchInput) {
          event.preventDefault();
          searchInput.focus();
        }
      } else if ((event.key === 'n' || event.key === 'N') && pathname === '/employees') {
        event.preventDefault();
        navigate(`/employees/new${search}`);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onShowHelp, navigate, pathname, search]);

  return { enabled, setEnabled };
}
