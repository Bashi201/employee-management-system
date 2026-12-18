import { useEffect, useState } from 'react';
import { ArrowRight, Briefcase, Building2 } from 'lucide-react';
import { getEmployeeChanges } from '../services/api.js';
import { formatDateTime } from '../utils/format.js';

// One "old → new" line, shown only for the field that actually changed
function ChangeLine({ icon: Icon, label, from, to }) {
  return (
    <p className="timeline-change">
      <Icon aria-hidden="true" size={15} className="timeline-change-icon" />
      <span className="timeline-change-label">{label}:</span>
      <span>{from || '—'}</span>
      <ArrowRight aria-hidden="true" size={14} className="timeline-arrow" />
      <span className="sr-only">changed to</span>
      <span className="timeline-change-new">{to || '—'}</span>
    </p>
  );
}

/**
 * Timeline of an employee's department and job-title changes (newest first), read from
 * GET /employees/{id}/changes. The parent keys it by department + job title, so it
 * reloads after an edit that records a new change.
 */
export default function EmployeeHistory({ employeeId }) {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState({ data: [], error: '', loadedKey: null });
  const requestKey = `${employeeId}|${nonce}`;
  const loading = state.loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getEmployeeChanges(employeeId, { signal: controller.signal })
      .then((data) => setState({ data: Array.isArray(data) ? data : [], error: '', loadedKey: requestKey }))
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setState({ data: [], error: err?.message || 'Unable to load history.', loadedKey: requestKey });
        }
      });
    return () => controller.abort();
  }, [employeeId, requestKey]);

  if (loading) {
    return (
      <div className="loading-panel timeline-loading" role="status" aria-label="Loading change history">
        <div className="skeleton-row medium" />
        <div className="skeleton-row short" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="alert alert-error alert-with-action" role="alert">
        <span>Change history couldn&apos;t be loaded: {state.error}</span>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setNonce((n) => n + 1)}>
          Retry
        </button>
      </div>
    );
  }

  if (state.data.length === 0) {
    return <p className="timeline-empty">No department or job-title changes recorded yet.</p>;
  }

  return (
    <ol className="timeline">
      {state.data.map((change) => (
        <li key={change.changeId} className="timeline-item">
          <span className="timeline-dot" aria-hidden="true" />
          <time className="timeline-date" dateTime={change.changedAt}>
            {formatDateTime(change.changedAt)}
          </time>
          {change.oldJobTitle !== change.newJobTitle && (
            <ChangeLine icon={Briefcase} label="Job title" from={change.oldJobTitle} to={change.newJobTitle} />
          )}
          {change.oldDepartment !== change.newDepartment && (
            <ChangeLine
              icon={Building2}
              label="Department"
              from={change.oldDepartment}
              to={change.newDepartment}
            />
          )}
        </li>
      ))}
    </ol>
  );
}
