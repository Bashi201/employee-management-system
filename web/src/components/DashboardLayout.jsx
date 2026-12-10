import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

/**
 * Shared HR dashboard shell with a responsive navy sidebar and main content container.
 */
export default function DashboardLayout({ userEmail = null, onSignOut = null, children = null }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close mobile drawer when backdrop or nav link is clicked
  const closeSidebar = () => setSidebarOpen(false);
  // Highlight Directory link on both '/' and '/employees'
  const isDirectoryActive = location.pathname === '/' || location.pathname === '/employees';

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
          <NavLink
            to="/"
            end
            className={() => `sidebar-link${isDirectoryActive ? ' active' : ''}`}
            onClick={closeSidebar}
          >
            Employee Directory
          </NavLink>
          <NavLink
            to="/employees/new"
            end
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            onClick={closeSidebar}
          >
            Add Employee
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {userEmail ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Signed in as</span>
              <span style={{ wordBreak: 'break-word', fontWeight: 600, color: '#ffffff' }}>
                {userEmail}
              </span>
              {typeof onSignOut === 'function' && (
                <button type="button" className="btn btn-secondary" onClick={onSignOut}>
                  Logout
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
