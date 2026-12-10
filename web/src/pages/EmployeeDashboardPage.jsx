import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DepartmentFilter from '../components/DepartmentFilter.jsx';
import EmployeeList from '../components/EmployeeList.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { getDepartments, getEmployees } from '../services/api.js';

const SEARCH_DEBOUNCE_MS = 250;

export default function EmployeeDashboardPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [departmentsState, setDepartmentsState] = useState({
    data: [],
    error: '',
    loadedNonce: -1,
  });

  const [employeesState, setEmployeesState] = useState({
    data: [],
    error: '',
    queryKey: null,
  });

  // Derive loading flags by comparing last completed key/nonce against current state
  const activeQueryKey = `${debouncedSearch}|${selectedDepartmentId}|${reloadNonce}`;
  const departmentsLoading = departmentsState.loadedNonce !== reloadNonce;
  const employeesLoading = employeesState.queryKey !== activeQueryKey;

  // Debounce non-empty search input without synchronous setState inside the effect
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load departments for the filter dropdown
  useEffect(() => {
    const controller = new AbortController();

    getDepartments({ signal: controller.signal })
      .then((data) => {
        setDepartmentsState({
          data: Array.isArray(data) ? data : [],
          error: '',
          loadedNonce: reloadNonce,
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setDepartmentsState((prev) => ({
            ...prev,
            error: err?.message || 'Failed to load departments.',
            loadedNonce: reloadNonce,
          }));
        }
      });

    return () => controller.abort();
  }, [reloadNonce]);

  // Fetch employees whenever debounced search or department filter changes
  useEffect(() => {
    const controller = new AbortController();

    getEmployees(
      { name: debouncedSearch, departmentId: selectedDepartmentId },
      { signal: controller.signal },
    )
      .then((data) => {
        setEmployeesState({
          data: Array.isArray(data) ? data : [],
          error: '',
          queryKey: activeQueryKey,
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setEmployeesState({
            data: [],
            error: err?.message || 'Failed to load employees.',
            queryKey: activeQueryKey,
          });
        }
      });

    return () => controller.abort();
  }, [debouncedSearch, selectedDepartmentId, reloadNonce, activeQueryKey]);

  const employees = employeesState.data;
  const errorMessage = employeesState.error || departmentsState.error;

  // Count total, active, and inactive employees for summary cards
  const { totalCount, activeCount, inactiveCount } = useMemo(() => {
    let active = 0;
    let inactive = 0;
    for (const emp of employees) {
      if (emp.status === 'ACTIVE') {
        active += 1;
      } else {
        inactive += 1;
      }
    }
    return {
      totalCount: employees.length,
      activeCount: active,
      inactiveCount: inactive,
    };
  }, [employees]);

  const hasActiveFilters = Boolean(searchTerm.trim() || selectedDepartmentId);

  // Update search text; clear debounced query immediately when input is emptied
  const handleSearchChange = (nextValue) => {
    setSearchTerm(nextValue);
    if (!nextValue.trim()) {
      setDebouncedSearch('');
    }
  };

  // Clear all search and department filters at once
  const handleResetFilters = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setSelectedDepartmentId('');
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Directory</h1>
          <p className="page-subtitle">
            Search, filter, and manage employee records across all departments.
          </p>
        </div>
        <Link to="/employees/new" className="btn btn-primary">
          + Add Employee
        </Link>
      </div>

      <div className="grid grid-3 summary-grid">
        <div className="card summary-card">
          <div className="summary-card-header">
            <span className="summary-label">Total Employees</span>
          </div>
          <div className="summary-value">{employeesLoading ? '—' : totalCount}</div>
          <span className="summary-meta">
            {hasActiveFilters ? 'Matching current filters' : 'Across all departments'}
          </span>
        </div>

        <div className="card summary-card">
          <div className="summary-card-header">
            <span className="summary-label">Active</span>
            <span className="badge badge-active">ACTIVE</span>
          </div>
          <div className="summary-value">{employeesLoading ? '—' : activeCount}</div>
          <span className="summary-meta">Currently active staff</span>
        </div>

        <div className="card summary-card">
          <div className="summary-card-header">
            <span className="summary-label">Inactive</span>
            <span className="badge badge-inactive">INACTIVE</span>
          </div>
          <div className="summary-value">{employeesLoading ? '—' : inactiveCount}</div>
          <span className="summary-meta">Former or on-leave records</span>
        </div>
      </div>

      <div className="card filter-card">
        <div className="card-body">
          <div className="filter-bar">
            <SearchBox
              value={searchTerm}
              onChange={handleSearchChange}
              onClear={() => handleSearchChange('')}
            />

            <DepartmentFilter
              value={selectedDepartmentId}
              onChange={setSelectedDepartmentId}
              departments={departmentsState.data}
              loading={departmentsLoading}
            />

            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          className="alert alert-error"
          role="alert"
          style={{
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      <EmployeeList
        employees={employees}
        loading={employeesLoading}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
      />
    </section>
  );
}
