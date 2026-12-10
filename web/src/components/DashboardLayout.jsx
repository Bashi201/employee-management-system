import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/employees', label: 'Employee Directory', end: true },
  { to: '/employees/new', label: 'Add Employee', end: true },
];

/**
 * Shared HR dashboard shell with a responsive navy sidebar and main content container.
 */
export default function DashboardLayout({ userEmail = null, onSignOut = null, children = null }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="dashboard-shell">
      <div
        className={`sidebar-backdrop${sidebarOpen ? ' visible' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <aside className={`sidebar${sidebarOpen ? ' sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="sidebar-brand-title">Employee Directory</div>
          <div className="sidebar-brand-subtitle">HR Management System</div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Workspace</div>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              onClick={closeSidebar}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {userEmail ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ wordBreak: 'break-word' }}>{userEmail}</span>
              {typeof onSignOut === 'function' && (
                <button type="button" className="btn btn-secondary" onClick={onSignOut}>
                  Sign Out
                </button>
              )}
            </div>
          ) : (
            <span>HR Portal Shell</span>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <span className="topbar-title">Employee Directory</span>
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? 'Close' : 'Menu'}
          </button>
        </header>

        <main className="page-container">{children || <Outlet />}</main>
      </div>
    </div>
  );
}
