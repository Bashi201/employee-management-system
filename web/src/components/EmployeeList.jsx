import { Link } from 'react-router-dom';
import EmployeeCard from './EmployeeCard.jsx';

/**
 * Responsive employee listing: table on desktop widths and stacked cards on mobile widths.
 */
export default function EmployeeList({
  employees,
  loading = false,
  hasActiveFilters = false,
  onResetFilters = null,
}) {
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

  if (!employees || employees.length === 0) {
    return (
      <div className="card empty-state">
        <h2 className="empty-state-title">
          {hasActiveFilters ? 'No matching employees found' : 'No employees yet'}
        </h2>
        <p className="empty-state-text">
          {hasActiveFilters
            ? 'Try adjusting your search term or selecting a different department.'
            : 'Get started by adding the first employee to the directory.'}
        </p>
        {hasActiveFilters && typeof onResetFilters === 'function' ? (
          <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
            Clear Filters
          </button>
        ) : (
          <Link to="/employees/new" className="btn btn-primary">
            Add Employee
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="card employee-table-view">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Job Title</th>
                <th>Department</th>
                <th>Email</th>
                <th>Hire Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const isActive = employee.status === 'ACTIVE';
                return (
                  <tr key={employee.employeeId}>
                    <td>
                      <Link
                        to={`/employees/${employee.employeeId}`}
                        className="employee-name-link"
                      >
                        {employee.name}
                      </Link>
                    </td>
                    <td>{employee.jobTitle}</td>
                    <td>{employee.departmentName}</td>
                    <td>{employee.email}</td>
                    <td>{employee.hireDate}</td>
                    <td>
                      <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>
                        {employee.status}
                      </span>
                    </td>
                    <td>
                      <div className="employee-actions">
                        <Link
                          to={`/employees/${employee.employeeId}`}
                          className="btn btn-outline btn-sm"
                        >
                          View
                        </Link>
                        <Link
                          to={`/employees/${employee.employeeId}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="employee-cards-view">
        {employees.map((employee) => (
          <EmployeeCard key={employee.employeeId} employee={employee} />
        ))}
      </div>
    </>
  );
}
