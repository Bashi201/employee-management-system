import { Moon, Sun } from 'lucide-react';
import useTheme from '../hooks/useTheme.js';

/**
 * Light/dark switch for the top bar. A toggle button with a fixed name ("Dark mode") and
 * aria-pressed, so screen readers announce "Dark mode, toggle button, pressed/not pressed".
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      className="icon-btn theme-toggle"
      aria-label="Dark mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
    </button>
  );
}
