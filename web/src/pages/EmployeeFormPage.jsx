import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmployeeForm from '../components/EmployeeForm.jsx';
import {
  createEmployee,
  getDepartments,
  getEmployeeById,
  updateEmployee,
} from '../services/api.js';

export default function EmployeeFormPage() {
  // Reuse this page for both Create (/employees/new) and Edit (/employees/:id/edit)
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [reloadNonce, setReloadNonce] = useState(0);
  const [departmentsState, setDepartmentsState] = useState({
    data: [],
    error: '',
    loadedNonce: -1,
  });
  const [employeeState, setEmployeeState] = useState({
    data: null,
    error: '',
    errorStatus: null,
    loadedKey: null,
  });

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState(null);

  // Derive loading flags from completed keys vs. current route/retry state
  const editRequestKey = isEdit ? `${id}|${reloadNonce}` : 'new';
  const departmentsLoading = departmentsState.loadedNonce !== reloadNonce;
  const employeeLoading = isEdit && employeeState.loadedKey !== editRequestKey;

  // Load departments for the form dropdown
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
          setDepartmentsState({
            data: [],
            error: err?.message || 'Unable to load departments.',
            loadedNonce: reloadNonce,
          });
        }
      });

    return () => controller.abort();
  }, [reloadNonce]);

  // Load existing employee data only in edit mode
  useEffect(() => {
    if (!isEdit) {
      return undefined;
    }

    const controller = new AbortController();

    getEmployeeById(id, { signal: controller.signal })
      .then((data) => {
        setEmployeeState({
          data,
          error: '',
          errorStatus: null,
          loadedKey: editRequestKey,
        });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setEmployeeState({
            data: null,
            error: err?.message || 'Unable to load employee.',
            errorStatus: err?.status ?? null,
            loadedKey: editRequestKey,
          });
        }
      });

    return () => controller.abort();
  }, [id, isEdit, editRequestKey]);

  // Clear a single server-returned field error once the user edits that input
  const handleClearServerFieldError = (field) => {
    if (!serverFieldErrors || !serverFieldErrors[field]) {
      return;
    }
    setServerFieldErrors((prev) => {
      if (!prev) {
        return null;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Submit via PUT (edit) or POST (create), then navigate to the employee profile
  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors(null);

    try {
      if (isEdit) {
        const updated = await updateEmployee(id, payload);
        navigate(`/employees/${updated.employeeId}`, { replace: true });
      } else {
        const created = await createEmployee(payload);
        navigate(`/employees/${created.employeeId}`, { replace: true });
      }
    } catch (err) {
      // Map 400 fieldErrors or 409 duplicate-email conflict back to form inputs
      setServerError(err?.message || 'Failed to save employee.');
      if (err?.status === 400 && err?.fieldErrors) {
        setServerFieldErrors(err.fieldErrors);
      } else if (err?.status === 409) {
        setServerFieldErrors({ email: err.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const cancelTarget = isEdit ? `/employees/${id}` : '/';
  const loadError = employeeState.error || departmentsState.error;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Employee' : 'Add Employee'}</h1>
          <p className="page-subtitle">
            {isEdit
              ? 'Update employee details, department assignment, or job title.'
              : 'Create a new employee profile and assign a department.'}
          </p>
        </div>
        <Link to={cancelTarget} className="btn btn-outline">
          {isEdit ? 'Back to Profile' : 'Back to Dashboard'}
        </Link>
      </div>

      {employeeLoading && (
        <div className="card loading-panel" role="status" aria-label="Loading employee form">
          <div className="skeleton-row short" />
          <div className="skeleton-row" />
          <div className="skeleton-row medium" />
        </div>
      )}

      {!employeeLoading && loadError && (
        <div className="card">
          <div className="card-body">
            <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {employeeState.errorStatus === 404
                ? `Employee not found (ID: ${id}).`
                : loadError}
            </div>
            <div className="page-actions">
              <Link to="/" className="btn btn-secondary">
                Back to Dashboard
              </Link>
              {employeeState.errorStatus !== 404 && (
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

      {!employeeLoading && !loadError && (!isEdit || employeeState.data) && (
        <EmployeeForm
          key={isEdit ? `edit-${employeeState.data.employeeId}` : 'new'}
          initialValues={isEdit ? employeeState.data : null}
          departments={departmentsState.data}
          departmentsLoading={departmentsLoading}
          isEdit={isEdit}
          submitting={submitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
          onClearServerFieldError={handleClearServerFieldError}
          onSubmit={handleSubmit}
          onCancel={() => navigate(cancelTarget)}
        />
      )}
    </section>
  );
}
