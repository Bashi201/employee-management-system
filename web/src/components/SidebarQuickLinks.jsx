import { UserCheck, UserX } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { parseListQuery } from '../utils/listQuery.js';

const STATUS_VIEWS = [
  { status: 'ACTIVE', label: 'Active employees', icon: UserCheck },
  { status: 'INACTIVE', label: 'Inactive employees', icon: UserX },
];

/**
 * Sidebar shortcuts to filtered directory views. Filters live in the URL, so each is a plain
 * link (works with Back, new tab and bookmarks). The current view is marked aria-current.
 */
export default function SidebarQuickLinks({ onNavigate }) {
  const { pathname, search } = useLocation();
  const query = pathname.startsWith('/employees') ? parseListQuery(new URLSearchParams(search)) : null;

  return (
    <>
      <div className="sidebar-section-label">Quick views</div>
      {STATUS_VIEWS.map(({ status, label, icon: Icon }) => {
        const current = query?.status === status && !query.dept && !query.q;
        return (
          <Link
            key={status}
            to={`/employees?status=${status}`}
            className={`sidebar-link sidebar-link-sub${current ? ' active' : ''}`}
            aria-current={current ? 'page' : undefined}
            onClick={onNavigate}
          >
            <Icon aria-hidden="true" size={16} />
            <span className="sidebar-link-text">{label}</span>
          </Link>
        );
      })}
    </>
  );
}
