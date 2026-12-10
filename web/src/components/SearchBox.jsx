/**
 * Controlled search input with an inline clear button.
 */
export default function SearchBox({
  value,
  onChange,
  onClear = null,
  placeholder = 'Search by employee name...',
  disabled = false,
  id = 'employee-search',
}) {
  // Use custom onClear callback if provided; otherwise reset input to empty string
  const handleClear = () => {
    if (typeof onClear === 'function') {
      onClear();
    } else {
      onChange('');
    }
  };

  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">
        Search Employees
      </label>
      <div className="search-input-wrap">
        <input
          id={id}
          type="text"
          className="form-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          aria-label="Search employees by name"
        />
        {value && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClear}
            disabled={disabled}
            aria-label="Clear search"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
