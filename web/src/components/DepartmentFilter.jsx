import { useEffect, useState } from 'react';
import { getDepartments } from '../services/api.js';

/**
 * Department dropdown filter populated from GET /departments (or parent-supplied list).
 */
export default function DepartmentFilter({
  value,
  onChange,
  departments: controlledDepartments = null,
  loading: controlledLoading = false,
  disabled = false,
  id = 'department-filter',
}) {
  const [fetchedDepartments, setFetchedDepartments] = useState([]);
  const [fetching, setFetching] = useState(controlledDepartments === null);

  useEffect(() => {
    // Skip self-fetching when parent supplies departments via props
    if (controlledDepartments !== null) {
      return undefined;
    }

    const controller = new AbortController();
    getDepartments({ signal: controller.signal })
      .then((data) => {
        setFetchedDepartments(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        // Ignore expected cancellations on unmount
        if (error.name !== 'AbortError') {
          setFetchedDepartments([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setFetching(false);
        }
      });

    return () => controller.abort();
  }, [controlledDepartments]);

  // Prefer parent-controlled props when provided
  const departments = controlledDepartments ?? fetchedDepartments;
  const isLoading = controlledDepartments !== null ? controlledLoading : fetching;

  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">
        Department
      </label>
      <select
        id={id}
        className="form-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || isLoading}
        aria-label="Filter by department"
      >
        <option value="">{isLoading ? 'Loading departments...' : 'All Departments'}</option>
        {departments.map((dept) => (
          <option key={dept.departmentId} value={String(dept.departmentId)}>
            {dept.departmentName}
          </option>
        ))}
      </select>
    </div>
  );
}
