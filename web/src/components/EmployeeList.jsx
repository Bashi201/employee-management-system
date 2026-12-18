import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import useEmployeeLinks from '../hooks/useEmployeeLinks.js';
import { formatDate } from '../utils/format.js';
import { PAGE_SIZES } from '../utils/listQuery.js';
import DeleteEmployeeDialog from './DeleteEmployeeDialog.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import EmployeeCard from './EmployeeCard.jsx';
import EmployeeRowActions from './EmployeeRowActions.jsx';
import Pagination from './Pagination.jsx';
import StatusBadge from './StatusBadge.jsx';

const SORT_LABELS = { name: 'name', department: 'department', hireDate: 'hire date', status: 'status' };
const SKELETON_ROWS = 6;

// Column header that sorts on click. aria-sort sits on the <th>, only for the active column.
function SortableHeader({ sortKey, label, sort, dir, onSort }) {
  const active = sort === sortKey;
  const Icon = !active ? ChevronsUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" className={`sort-btn${active ? ' is-active' : ''}`} onClick={() => onSort(sortKey)}>
        {label}
        <Icon aria-hidden="true" size={14} className="sort-icon" />
      </button>
    </th>
  );
}

// Loading placeholder shaped like the real table (and cards on mobile), so nothing jumps on load
function EmployeeListSkeleton() {
  const rows = Array.from({ length: SKELETON_ROWS }, (_, index) => index);
  return (
    <div role="status" aria-label="Loading employees">
      <div className="card employee-table-view" aria-hidden="true">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                {['Name', 'Job title', 'Department', 'Email', 'Hire date', 'Status', ''].map((label) => (
                  <th key={label || 'actions'}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row}>
                  <td>
                    <span className="employee-name-cell">
                      <span className="skeleton-avatar" />
                      <span className="skeleton-line" style={{ width: `${60 + ((row * 17) % 30)}%` }} />
                    </span>
                  </td>
                  <td><span className="skeleton-line" /></td>
                  <td><span className="skeleton-line short" /></td>
                  <td><span className="skeleton-line" /></td>
                  <td><span className="skeleton-line short" /></td>
                  <td><span className="skeleton-pill" /></td>
                  <td><span className="skeleton-line short" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ul className="employee-cards-view" aria-hidden="true">
        {rows.slice(0, 3).map((row) => (
          <li key={row} className="card employee-card skeleton-card">
            <span className="skeleton-avatar skeleton-avatar-md" />
            <span className="skeleton-line" />
            <span className="skeleton-line short" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Responsive employee listing: table on desktop widths and stacked cards on mobile widths.
 */
export default function EmployeeList({
  employees,
  sort = 'hireDate',
  dir = 'desc',
  onSort = null,
  pagination = null,
  loading = false,
  refreshing = false,
  hasActiveFilters = false,
  onResetFilters = null,
  onEmployeeDeleted = null,
}) {
  // Row whose Delete was clicked; the confirm dialog is shared with the side panel
  const [pendingDelete, setPendingDelete] = useState(null);
  const deleteReturnRef = useRef(null);
  const links = useEmployeeLinks();

  const requestDelete = (employee, button) => {
    deleteReturnRef.current = button;
    setPendingDelete(employee);
  };

  // Skeleton only on the first load
  if (loading) {
    return <EmployeeListSkeleton />;
  }

  const headerProps = { sort, dir, onSort };

  // Context-aware empty state (no filter match vs. empty directory)
  if (!employees || employees.length === 0) {
    return (
      <div className="card empty-state">
        <h2 className="empty-state-title">
          {hasActiveFilters ? 'No matching employees found' : 'No employees yet'}
        </h2>
        <p className="empty-state-text">
          {hasActiveFilters
            ? 'Try a different name or department, or clear the filters to see everyone.'
            : 'Use the Add employee button above to create the first record.'}
        </p>
        {hasActiveFilters && typeof onResetFilters === 'function' && (
          <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
            Clear filters
          </button>
        )}
      </div>
    );
  }

  // Both views are rendered; CSS shows one depending on viewport width
  return (
    <div className={`employee-results${refreshing ? ' is-refreshing' : ''}`} aria-busy={refreshing}>
      <div className="card employee-table-view">
        {/* Long pages (25/50 rows) scroll inside the card so the header stays in view */}
        <div className={`table-wrapper${pagination?.size > PAGE_SIZES[0] ? ' is-scrollable' : ''}`}>
          <table className="data-table">
            <caption className="sr-only">
              Employees, sorted by {SORT_LABELS[sort]}, {dir === 'asc' ? 'ascending' : 'descending'}
            </caption>
            <thead>
              <tr>
                <SortableHeader sortKey="name" label="Name" {...headerProps} />
                <th scope="col">Job title</th>
                <SortableHeader sortKey="department" label="Department" {...headerProps} />
                <th scope="col">Email</th>
                <SortableHeader sortKey="hireDate" label="Hire date" {...headerProps} />
                <SortableHeader sortKey="status" label="Status" {...headerProps} />
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.employeeId}>
                  <td>
                    <span className="employee-name-cell">
                      <EmployeeAvatar name={employee.name} size="sm" />
                      <Link to={links.view(employee.employeeId)} className="employee-name-link">
                        {employee.name}
                      </Link>
                    </span>
                  </td>
                  <td className="cell-truncate" title={employee.jobTitle}>
                    {employee.jobTitle}
                  </td>
                  <td>{employee.departmentName}</td>
                  <td className="cell-truncate cell-truncate-wide" title={employee.email}>
                    {employee.email}
                  </td>
                  <td>
                    <time dateTime={employee.hireDate}>{formatDate(employee.hireDate)}</time>
                  </td>
                  <td>
                    <StatusBadge status={employee.status} />
                  </td>
                  <td className="cell-actions">
                    <EmployeeRowActions employee={employee} onDelete={requestDelete} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="employee-cards-view">
        {employees.map((employee) => (
          <li key={employee.employeeId}>
            <EmployeeCard employee={employee} onDelete={requestDelete} />
          </li>
        ))}
      </ul>

      {pagination && pagination.total > PAGE_SIZES[0] && <Pagination {...pagination} />}

      {pendingDelete && (
        <DeleteEmployeeDialog
          employee={pendingDelete}
          open
          onOpenChange={(open) => !open && setPendingDelete(null)}
          returnFocusRef={deleteReturnRef}
          onDeleted={() => {
            setPendingDelete(null);
            onEmployeeDeleted?.();
          }}
        />
      )}
    </div>
  );
}
