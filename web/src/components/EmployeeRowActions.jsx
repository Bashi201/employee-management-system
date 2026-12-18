import { Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import useEmployeeLinks from '../hooks/useEmployeeLinks.js';

/**
 * View / Edit / Delete icon buttons for one employee, used by both the table rows and the
 * mobile cards. Each has a unique accessible name ("Edit Alice Perera") and a tooltip.
 */
export default function EmployeeRowActions({ employee, onDelete }) {
  const links = useEmployeeLinks();
  return (
    <div className="row-actions">
      <Link
        to={links.view(employee.employeeId)}
        className="icon-btn"
        aria-label={`View ${employee.name}`}
        title="View"
      >
        <Eye aria-hidden="true" size={16} />
      </Link>
      <Link
        to={links.edit(employee.employeeId)}
        className="icon-btn"
        aria-label={`Edit ${employee.name}`}
        title="Edit"
      >
        <Pencil aria-hidden="true" size={16} />
      </Link>
      <button
        type="button"
        className="icon-btn icon-btn-danger"
        aria-label={`Delete ${employee.name}`}
        title="Delete"
        onClick={(event) => onDelete(employee, event.currentTarget)}
      >
        <Trash2 aria-hidden="true" size={16} />
      </button>
    </div>
  );
}
