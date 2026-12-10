import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EmployeeDetails from '../components/EmployeeDetails.jsx';
import { getEmployeeById } from '../services/api.js';

export default function EmployeeDetailsPage() {
  const { id } = useParams();
  const [reloadNonce, setReloadNonce] = useState(0);

  const [state, setState] = useState({
    employee: null,
    error: '',
    errorStatus: null,
    loadedKey: null,
  });

  // Derive loading state by comparing completed requestKey against current route ID + retry count
  const requestKey = `${id}|${reloadNonce}`;
  const loading = state.loadedKey !== requestKey;

  // Fetch employee profile whenever ID changes or user clicks Retry
  useEffect(() => {
    const controller = new AbortController();

    getEmployeeById(id, { signal: controller.signal })
      .then((data) => {
        setState({
          employee: data,
          error: '',
          errorStatus: null,
          loadedKey: requestKey,
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setState({
            employee: null,
            error: err?.message || 'Unable to load employee details.',
            errorStatus: err?.status ?? null,
            loadedKey: requestKey,
          });
        }
      });

    return () => controller.abort();
  }, [id, reloadNonce, requestKey]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Employee Profile</h1>
          <p className="page-subtitle">View employee directory record and department assignment.</p>
        </div>
        <div className="page-actions">
          <Link to="/" className="btn btn-outline">
            Back to Dashboard
          </Link>
          {!loading && state.employee && (
            <Link to={`/employees/${state.employee.employeeId}/edit`} className="btn btn-primary">
              Edit Employee
            </Link>
          )}
        </div>
      </div>

      {loading && (
        <div className="card loading-panel" role="status" aria-label="Loading employee profile">
          <div className="skeleton-row short" />
          <div className="skeleton-row" />
          <div className="skeleton-row medium" />
          <div className="skeleton-row" />
        </div>
      )}

      {!loading && state.error && (
        <div className="card">
          <div className="card-body">
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {state.errorStatus === 404
                ? `Employee not found (ID: ${id}). They may not exist in the directory.`
                : state.error}
            </div>
            <div className="page-actions">
              <Link to="/" className="btn btn-secondary">
                Back to Dashboard
              </Link>
              {state.errorStatus !== 404 && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setReloadNonce((n) => n + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {!loading && !state.error && state.employee && <EmployeeDetails employee={state.employee} />}
    </section>
  );
}
