import { useEffect, useState } from 'react';
import { Building2, UserCheck, UserX } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getDepartments } from '../services/api.js';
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
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    getDepartments({ signal: controller.signal })
      .then((data) => setDepartments(Array.isArray(data) ? data : []))
      // Shortcuts are optional: on failure the section is simply left out
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const query = pathname.startsWith('/employees') ? parseListQuery(new URLSearchParams(search)) : null;

  const renderLink = ({ key, to, label, icon: Icon, current }) => (
    <Link
      key={key}
      to={to}
      className={`sidebar-link sidebar-link-sub${current ? ' active' : ''}`}
      aria-current={current ? 'page' : undefined}
      onClick={onNavigate}
    >
      <Icon aria-hidden="true" size={16} />
      <span className="sidebar-link-text">{label}</span>
    </Link>
  );

  return (
    <>
      <div className="sidebar-section-label">Quick views</div>
      {STATUS_VIEWS.map(({ status, label, icon }) =>
        renderLink({
          key: status,
          to: `/employees?status=${status}`,
          label,
          icon,
          current: query?.status === status && !query.dept && !query.q,
        }),
      )}

      {departments.length > 0 && (
        <>
          <div className="sidebar-section-label">Departments</div>
          {departments.map((dept) =>
            renderLink({
              key: dept.departmentId,
              to: `/employees?dept=${dept.departmentId}`,
              label: dept.departmentName,
              icon: Building2,
              current: query?.dept === String(dept.departmentId) && !query.status && !query.q,
            }),
          )}
        </>
      )}
    </>
  );
}
