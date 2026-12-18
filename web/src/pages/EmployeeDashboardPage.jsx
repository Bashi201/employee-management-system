import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, UserCheck, Users, UserX } from 'lucide-react';
import { Link, useOutlet, useSearchParams } from 'react-router-dom';
import DepartmentFilter from '../components/DepartmentFilter.jsx';
import EmployeeList from '../components/EmployeeList.jsx';
import SearchBox from '../components/SearchBox.jsx';
import StatusFilter from '../components/StatusFilter.jsx';
import SummaryCard from '../components/SummaryCard.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useEmployeeLinks from '../hooks/useEmployeeLinks.js';
import { getDepartments, getEmployees } from '../services/api.js';
import { applyListQuery, defaultDirFor, paginate, parseListQuery, sortEmployees } from '../utils/listQuery.js';

const SEARCH_DEBOUNCE_MS = 250;

export default function EmployeeDashboardPage() {
  // Search, filters, sort and page live in the URL, so a refresh, a shared link or closing a
  // panel keeps them. Changes replace the history entry, so Back leaves the directory rather
  // than stepping through every filter tweak.
  const [searchParams, setSearchParams] = useSearchParams();
  const query = parseListQuery(searchParams);
  const links = useEmployeeLinks();

  const updateQuery = useCallback(
    (changes) => setSearchParams((prev) => applyListQuery(prev, changes), { replace: true }),
    [setSearchParams],
  );

  // The input updates on every keystroke; the URL (and the fetch) follow after a short debounce
  const [searchTerm, setSearchTerm] = useState(query.q);
  const [syncedQ, setSyncedQ] = useState(query.q);
  // Last q the input itself wrote, so that write never overwrites characters typed since
  // (set before the URL update, so it is never older than the q it guards)
  const [writtenQ, setWrittenQ] = useState(query.q);
  if (query.q !== syncedQ) {
    setSyncedQ(query.q);
    // Only mirror URL changes made elsewhere (Back button, a shared link) into the input
    if (query.q !== writtenQ) {
      // From here on this outside value is the baseline, so returning to an earlier search
      // (e.g. Back after the sidebar link cleared it) refills the input too
      setWrittenQ(query.q);
      if (searchTerm.trim() !== query.q) {
        setSearchTerm(query.q);
      }
    }
  }
  const writeSearch = useCallback(
    (q) => {
      setWrittenQ(q);
      updateQuery({ q, page: 1 });
    },
    [updateQuery],
  );
  const debouncedSearch = query.q;
  const selectedDepartmentId = query.dept;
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

  // Debounce non-empty search input into the URL (a new search starts on page 1)
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed || trimmed === debouncedSearch) {
      return undefined;
    }

    const timer = setTimeout(() => {
      writeSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearch, writeSearch]);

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

  // Status filter, sort (default: newest hires first) and paging run on the fetched list
  const visibleEmployees = useMemo(() => {
    const filtered = query.status ? employees.filter((emp) => emp.status === query.status) : employees;
    return sortEmployees(filtered, query.sort, query.dir);
  }, [employees, query.status, query.sort, query.dir]);
  const pageInfo = paginate(visibleEmployees, query.page, query.size);

  // Count total, active, and inactive employees for summary cards (before the status filter,
  // so choosing "Inactive" doesn't zero the Active card)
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

  const resultCount = visibleEmployees.length;
  const hasActiveFilters = Boolean(searchTerm.trim() || selectedDepartmentId || query.status);

  // Update search text; clear the URL query immediately when the input is emptied
  const handleSearchChange = (nextValue) => {
    setSearchTerm(nextValue);
    if (!nextValue.trim() && debouncedSearch) {
      writeSearch('');
    }
  };

  // Clear search, department and status filters at once (sort and page size are kept)
  const handleResetFilters = () => {
    setSearchTerm('');
    setWrittenQ('');
    updateQuery({ q: '', dept: '', status: '', page: 1 });
  };

  // Clicking the active column flips direction; a new column starts at its natural direction
  const handleSort = (sortKey) => {
    const dir =
      query.sort === sortKey ? (query.dir === 'asc' ? 'desc' : 'asc') : defaultDirFor(sortKey);
    updateQuery({ sort: sortKey, dir, page: 1 });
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
        <Link to={links.create} className="btn btn-primary">
          <Plus aria-hidden="true" size={16} />
          Add employee
        </Link>
      </div>

      <div className="grid grid-3 summary-grid">
        <SummaryCard
          icon={Users}
          label="Total employees"
          value={totalCount}
          loading={initialLoading}
          meta={hasActiveFilters ? 'Matching current filters' : 'Across all departments'}
        />
        <SummaryCard
          icon={UserCheck}
          label="Active"
          value={activeCount}
          loading={initialLoading}
          share={initialLoading || totalCount === 0 ? null : activeCount / totalCount}
          meta="currently working"
        />
        <SummaryCard
          icon={UserX}
          label="Inactive"
          value={inactiveCount}
          loading={initialLoading}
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
              onChange={(dept) => updateQuery({ dept, page: 1 })}
              departments={departmentsState.data}
              loading={departmentsLoading}
            />

            <StatusFilter value={query.status} onChange={(status) => updateQuery({ status, page: 1 })} />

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
        {initialLoading ? '' : `${resultCount} ${resultCount === 1 ? 'employee' : 'employees'} found`}
      </p>

      <EmployeeList
        employees={pageInfo.pageItems}
        sort={query.sort}
        dir={query.dir}
        onSort={handleSort}
        pagination={{
          ...pageInfo,
          total: resultCount,
          size: query.size,
          onPageChange: (page) => updateQuery({ page }),
          onSizeChange: (size) => updateQuery({ size, page: 1 }),
        }}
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
