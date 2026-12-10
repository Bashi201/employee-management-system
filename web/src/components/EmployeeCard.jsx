import { Link } from 'react-router-dom';

/**
 * Responsive mobile card view for a single employee record.
 */
export default function EmployeeCard({ employee }) {
  const isActive = employee.status === 'ACTIVE';

  return (
    <article className="card employee-card">
      <div className="employee-card-top">
        <div>
          <Link to={`/employees/${employee.employeeId}`} className="employee-card-title">
            {employee.name}
          </Link>
          <p className="employee-card-subtitle">{employee.jobTitle}</p>
        </div>
        <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>
          {employee.status}
        </span>
      </div>

      <div className="employee-card-meta">
        <div>
          <span className="employee-card-meta-label">Department</span>
          <span>{employee.departmentName}</span>
        </div>
        <div>
          <span className="employee-card-meta-label">Hire Date</span>
          <span>{employee.hireDate}</span>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <span className="employee-card-meta-label">Email</span>
          <span style={{ wordBreak: 'break-word' }}>{employee.email}</span>
        </div>
      </div>

      <div className="employee-card-actions">
        <Link to={`/employees/${employee.employeeId}`} className="btn btn-outline btn-sm">
          View
        </Link>
        <Link to={`/employees/${employee.employeeId}/edit`} className="btn btn-secondary btn-sm">
          Edit
        </Link>
      </div>
    </article>
  );
}
