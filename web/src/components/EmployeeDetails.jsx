import { Link } from 'react-router-dom';

/**
 * Displays the full profile details of an employee inside a structured card.
 */
export default function EmployeeDetails({ employee }) {
  const isActive = employee.status === 'ACTIVE';

  return (
    <div className="card">
      <div className="card-header">
        <div className="detail-header" style={{ width: '100%' }}>
          <div>
            <h2 className="detail-name">{employee.name}</h2>
            <p className="detail-role">{employee.jobTitle}</p>
          </div>
          <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>
            {employee.status}
          </span>
        </div>
      </div>

      <div className="card-body">
        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Employee ID</span>
            <span className="detail-value">#{employee.employeeId}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Department</span>
            <span className="detail-value">{employee.departmentName}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Email Address</span>
            <span className="detail-value">{employee.email}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Job Title</span>
            <span className="detail-value">{employee.jobTitle}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Hire Date</span>
            <span className="detail-value">{employee.hireDate}</span>
          </div>

          <div className="detail-item">
            <span className="detail-label">Employment Status</span>
            <div>
              <span className={`badge ${isActive ? 'badge-active' : 'badge-inactive'}`}>
                {employee.status}
              </span>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/" className="btn btn-outline">
            Back to Dashboard
          </Link>
          <Link to={`/employees/${employee.employeeId}/edit`} className="btn btn-primary">
            Edit Employee
          </Link>
        </div>
      </div>
    </div>
  );
}
