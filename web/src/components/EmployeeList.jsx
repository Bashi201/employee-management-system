import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../utils/format.js';
import DeleteEmployeeDialog from './DeleteEmployeeDialog.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import EmployeeCard from './EmployeeCard.jsx';
import EmployeeRowActions from './EmployeeRowActions.jsx';
import StatusBadge from './StatusBadge.jsx';

/**
 * Responsive employee listing: table on desktop widths and stacked cards on mobile widths.
 */
export default function EmployeeList({
  employees,
  loading = false,
  refreshing = false,
  hasActiveFilters = false,
  onResetFilters = null,
  onEmployeeDeleted = null,
}) {
  // Row whose Delete was clicked; the confirm dialog is shared with the side panel
  const [pendingDelete, setPendingDelete] = useState(null);
  const deleteReturnRef = useRef(null);

  const requestDelete = (employee, button) => {
    deleteReturnRef.current = button;
    setPendingDelete(employee);
  };

  // Skeleton rows only on the first load
  if (loading) {
    return (
      <div className="card loading-panel" role="status" aria-label="Loading employees">
        <div className="skeleton-row short" />
        <div className="skeleton-row" />
        <div className="skeleton-row medium" />
        <div className="skeleton-row" />
      </div>
    );
  }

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
        <div className="table-wrapper">
          <table className="data-table">
            <caption className="sr-only">Employees, newest hires first</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Job title</th>
                <th scope="col">Department</th>
                <th scope="col">Email</th>
                <th scope="col" aria-sort="descending">
                  Hire date
                </th>
                <th scope="col">Status</th>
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
                      <Link to={`/employees/${employee.employeeId}`} className="employee-name-link">
                        {employee.name}
                      </Link>
                    </span>
                  </td>
                  <td>{employee.jobTitle}</td>
                  <td>{employee.departmentName}</td>
                  <td>{employee.email}</td>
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
