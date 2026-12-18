import { Building2, CalendarDays, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import useEmployeeLinks from '../hooks/useEmployeeLinks.js';
import { formatDate } from '../utils/format.js';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import EmployeeRowActions from './EmployeeRowActions.jsx';
import StatusBadge from './StatusBadge.jsx';

/**
 * Mobile card for a single employee, with the same View / Edit / Delete actions as a table row.
 */
export default function EmployeeCard({ employee, onDelete }) {
  const links = useEmployeeLinks();
  return (
    <article className="card employee-card">
      <div className="employee-card-top">
        <EmployeeAvatar name={employee.name} size="md" />
        <div className="employee-card-identity">
          <h2 className="employee-card-heading">
            <Link to={links.view(employee.employeeId)} className="employee-card-title">
              {employee.name}
            </Link>
          </h2>
          <p className="employee-card-subtitle">{employee.jobTitle}</p>
        </div>
        <StatusBadge status={employee.status} />
      </div>

      <dl className="employee-card-meta">
        <div className="employee-card-meta-row">
          <Building2 aria-hidden="true" size={15} className="employee-card-meta-icon" />
          <dt className="employee-card-meta-label">Department</dt>
          <dd>{employee.departmentName}</dd>
        </div>
        <div className="employee-card-meta-row">
          <CalendarDays aria-hidden="true" size={15} className="employee-card-meta-icon" />
          <dt className="employee-card-meta-label">Hire date</dt>
          <dd>
            <time dateTime={employee.hireDate}>{formatDate(employee.hireDate)}</time>
          </dd>
        </div>
        <div className="employee-card-meta-row employee-card-meta-wide">
          <Mail aria-hidden="true" size={15} className="employee-card-meta-icon" />
          <dt className="employee-card-meta-label">Email</dt>
          <dd>{employee.email}</dd>
        </div>
      </dl>

      <div className="employee-card-actions">
        <EmployeeRowActions employee={employee} onDelete={onDelete} />
      </div>
    </article>
  );
}
