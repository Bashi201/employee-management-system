import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Users, X } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import useKeyboardShortcuts from '../hooks/useKeyboardShortcuts.js';
import useNow from '../hooks/useNow.js';
import KeyboardShortcutsDialog from './KeyboardShortcutsDialog.jsx';
import LiveClock from './LiveClock.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import SidebarQuickLinks from './SidebarQuickLinks.jsx';

/**
 * Shared HR dashboard shell with a responsive navy sidebar and main content container.
 */
export default function DashboardLayout({ userEmail = null, onSignOut = null, children = null }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const now = useNow();
  // A sidebar quick view (status or department filter) takes the highlight from the main link
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const quickViewActive = params.has('status') || params.has('dept');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // Element to refocus when the shortcuts dialog closes (the menu trigger, or whatever had focus)
  const shortcutsOpenerRef = useRef(null);
  const showShortcuts = useCallback((opener) => {
    shortcutsOpenerRef.current = opener instanceof HTMLElement ? opener : document.activeElement;
    setShortcutsOpen(true);
  }, []);
  const shortcuts = useKeyboardShortcuts(showShortcuts);
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  // Close the mobile drawer and hand focus back to the button that opened it
  const closeSidebar = () => {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  };

  // Esc closes the mobile drawer
  useEffect(() => {
    if (!sidebarOpen) {
      return undefined;
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="dashboard-shell">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <div
        className={`sidebar-backdrop${sidebarOpen ? ' visible' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <aside id="primary-sidebar" className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`}>
        {/* Same logo mark as the login screen */}
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">
            <Users size={20} />
          </span>
          <div>
            <div className="sidebar-brand-title">Employee Directory</div>
            <div className="sidebar-brand-subtitle">HR Management System</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <div className="sidebar-section-label">Workspace</div>
          {/* Stays highlighted while a side panel (/employees/...) is open over the directory */}
          <NavLink
            to="/employees"
            className={({ isActive }) => `sidebar-link${isActive && !quickViewActive ? ' active' : ''}`}
            aria-current={quickViewActive ? 'false' : 'page'}
            onClick={() => setSidebarOpen(false)}
          >
            <Users aria-hidden="true" size={18} />
            Employee Directory
          </NavLink>

          <SidebarQuickLinks onNavigate={() => setSidebarOpen(false)} />
        </nav>

      </aside>

      <div className="main-area">
        {/* Top navigation: page context on the left; date/time and account on the right */}
        <header className="topbar">
          <div className="topbar-start">
            <button
              ref={menuButtonRef}
              type="button"
              className="mobile-menu-btn"
              aria-controls="primary-sidebar"
              aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setSidebarOpen((open) => !open)}
            >
              {sidebarOpen ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
            </button>
            <div className="topbar-greeting">
              <span className="topbar-greeting-title">{greeting}</span>
              <span className="topbar-greeting-text">Here&apos;s your team directory for today.</span>
            </div>
            <div className="topbar-context">
              <span className="topbar-title">Employee Directory</span>
              <span className="topbar-subtitle">HR Management System</span>
            </div>
          </div>
          <div className="topbar-end">
            <LiveClock now={now} />
            <span className="topbar-divider" aria-hidden="true" />
            {userEmail && (
              <ProfileMenu userEmail={userEmail} onSignOut={onSignOut} onShowShortcuts={showShortcuts} />
            )}
          </div>
        </header>

        <main id="main" tabIndex={-1} className="page-container">
          {children || <Outlet />}
        </main>

        <KeyboardShortcutsDialog
          open={shortcutsOpen}
          onOpenChange={setShortcutsOpen}
          enabled={shortcuts.enabled}
          onEnabledChange={shortcuts.setEnabled}
          returnFocusRef={shortcutsOpenerRef}
        />
      </div>
    </div>
  );
}
