/**
 * Active / Inactive status filter for the directory (empty value = all statuses).
 */
export default function StatusFilter({ value, onChange, id = 'status-filter' }) {
  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">
        Status
      </label>
      <select id={id} className="form-select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All statuses</option>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>
    </div>
  );
}
