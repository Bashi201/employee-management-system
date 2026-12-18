import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, UserCheck, Users, UserX } from 'lucide-react';
import { Link, useOutlet } from 'react-router-dom';
import DepartmentFilter from '../components/DepartmentFilter.jsx';
import EmployeeList from '../components/EmployeeList.jsx';
import SearchBox from '../components/SearchBox.jsx';
import SummaryCard from '../components/SummaryCard.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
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
  // Skeleton only on the very first load; later refetches keep the previous rows on screen
  const initialLoading = employeesState.queryKey === null;

  // Side panel (view/add/edit) rendered from the nested route; it calls refresh() after a change
  const refresh = useCallback(() => setReloadNonce((n) => n + 1), []);
  const panel = useOutlet({ refresh });

  // The open panel names the tab itself; only title the page when no panel is open
  useDocumentTitle(panel ? undefined : 'Employees');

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

  // Newest hires first; same hire date -> most recently added record first.
  // ISO dates (YYYY-MM-DD) compare correctly as strings.
  const employees = useMemo(
    () =>
      [...employeesState.data].sort(
        (a, b) =>
          String(b.hireDate ?? '').localeCompare(String(a.hireDate ?? '')) ||
          b.employeeId - a.employeeId,
      ),
    [employeesState.data],
  );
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
          <Plus aria-hidden="true" size={16} />
          Add employee
        </Link>
      </div>

      <div className="grid grid-3 summary-grid">
        <SummaryCard
          icon={Users}
          label="Total employees"
          value={initialLoading ? '—' : totalCount}
          meta={hasActiveFilters ? 'Matching current filters' : 'Across all departments'}
        />
        <SummaryCard
          icon={UserCheck}
          label="Active"
          value={initialLoading ? '—' : activeCount}
          share={initialLoading || totalCount === 0 ? null : activeCount / totalCount}
          meta="currently working"
        />
        <SummaryCard
          icon={UserX}
          label="Inactive"
          value={initialLoading ? '—' : inactiveCount}
          share={initialLoading || totalCount === 0 ? null : inactiveCount / totalCount}
          meta="former or on leave"
        />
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
              Clear filters
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="alert alert-error alert-with-action" role="alert">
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

      {/* Announce result counts to screen readers after each search or filter */}
      <p className="sr-only" role="status">
        {initialLoading ? '' : `${totalCount} ${totalCount === 1 ? 'employee' : 'employees'} found`}
      </p>

      <EmployeeList
        employees={employees}
        loading={initialLoading}
        refreshing={employeesLoading && !initialLoading}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onEmployeeDeleted={refresh}
      />

      {panel}
    </section>
  );
}
