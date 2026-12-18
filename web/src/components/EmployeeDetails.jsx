import { Building2, CalendarDays, Copy, Hourglass, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, formatTenure } from '../utils/format.js';
import EmployeeHistory from './EmployeeHistory.jsx';

// One icon + label + value tile
function InfoTile({ icon: Icon, label, children, wide = false }) {
  return (
    <div className={`info-tile${wide ? ' info-tile-wide' : ''}`}>
      <span className="info-tile-icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="info-tile-text">
        <dt className="info-tile-label">{label}</dt>
        <dd className="info-tile-value">{children}</dd>
      </div>
    </div>
  );
}

/**
 * Read-only employee profile for the side panel. Name, job title, status and ID live in the
 * profile header and the actions live in the footer, so neither is repeated here.
 */
export default function EmployeeDetails({ employee }) {
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(employee.email);
      toast.success('Email address copied');
    } catch {
      toast.error("Couldn't copy the email address");
    }
  };

  return (
    <div className="profile-sections">
      <section aria-labelledby="profile-contact-heading">
        <h3 id="profile-contact-heading" className="profile-section-title">
          Contact
        </h3>
        <dl className="info-grid">
          <InfoTile icon={Mail} label="Email address" wide>
            <span className="info-email">
              <a href={`mailto:${employee.email}`}>{employee.email}</a>
              <button
                type="button"
                className="icon-btn icon-btn-sm"
                onClick={copyEmail}
                aria-label="Copy email address"
                title="Copy email address"
              >
                <Copy aria-hidden="true" size={15} />
              </button>
            </span>
          </InfoTile>
        </dl>
      </section>

      <section aria-labelledby="profile-employment-heading">
        <h3 id="profile-employment-heading" className="profile-section-title">
          Employment
        </h3>
        <dl className="info-grid">
          <InfoTile icon={Building2} label="Department">
            {employee.departmentName}
          </InfoTile>
          <InfoTile icon={CalendarDays} label="Hire date">
            <time dateTime={employee.hireDate}>{formatDate(employee.hireDate)}</time>
          </InfoTile>
          <InfoTile icon={Hourglass} label="Time at company" wide>
            {formatTenure(employee.hireDate)}
          </InfoTile>
        </dl>
      </section>

      <section aria-labelledby="profile-history-heading">
        <h3 id="profile-history-heading" className="profile-section-title">
          History
        </h3>
        {/* Keyed so a saved department or job-title change reloads the timeline */}
        <EmployeeHistory
          key={`${employee.employeeId}|${employee.departmentName}|${employee.jobTitle}`}
          employeeId={employee.employeeId}
        />
      </section>
    </div>
  );
}
