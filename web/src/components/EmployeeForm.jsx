import { useState } from 'react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Map existing employee fields (or create defaults) into controlled string inputs
function buildInitialValues(initialValues) {
  return {
    name: initialValues?.name ?? '',
    email: initialValues?.email ?? '',
    jobTitle: initialValues?.jobTitle ?? '',
    departmentId:
      initialValues?.departmentId !== undefined && initialValues?.departmentId !== null
        ? String(initialValues.departmentId)
        : '',
    hireDate: initialValues?.hireDate ?? '',
    status: initialValues?.status ?? 'ACTIVE',
  };
}

// Client-side validation matching backend rules before submitting
function validateValues(values) {
  const errors = {};
  const trimmedName = values.name.trim();
  const trimmedEmail = values.email.trim();
  const trimmedTitle = values.jobTitle.trim();

  if (!trimmedName) {
    errors.name = 'Name is required.';
  } else if (trimmedName.length > 120) {
    errors.name = 'Name must be at most 120 characters.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  } else if (trimmedEmail.length > 150) {
    errors.email = 'Email must be at most 150 characters.';
  }

  if (!trimmedTitle) {
    errors.jobTitle = 'Job title is required.';
  } else if (trimmedTitle.length > 100) {
    errors.jobTitle = 'Job title must be at most 100 characters.';
  }

  if (!values.departmentId) {
    errors.departmentId = 'Department is required.';
  }

  if (!values.hireDate) {
    errors.hireDate = 'Hire date is required.';
  }

  if (values.status !== 'ACTIVE' && values.status !== 'INACTIVE') {
    errors.status = 'Status must be ACTIVE or INACTIVE.';
  }

  return errors;
}

/**
 * Controlled form for creating or editing an employee with client-side and server-side error display.
 */
export default function EmployeeForm({
  initialValues = null,
  departments = [],
  departmentsLoading = false,
  isEdit = false,
  submitting = false,
  serverError = '',
  serverFieldErrors = null,
  onClearServerFieldError = null,
  onSubmit,
  onCancel,
}) {
  const [values, setValues] = useState(() => buildInitialValues(initialValues));
  const [clientErrors, setClientErrors] = useState({});

  // Merge server and client errors (client errors take priority as user edits)
  const fieldErrors = {
    ...(serverFieldErrors || {}),
    ...clientErrors,
  };

  // Update field state and clear any stale validation error for that field
  const handleChange = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (typeof onClearServerFieldError === 'function') {
      onClearServerFieldError(field);
    }
  };

  // Validate locally first, then pass trimmed payload + numeric departmentId to parent
  const handleSubmit = (event) => {
    event.preventDefault();

    const validationErrors = validateValues(values);
    if (Object.keys(validationErrors).length > 0) {
      setClientErrors(validationErrors);
      return;
    }

    setClientErrors({});
    onSubmit({
      name: values.name.trim(),
      email: values.email.trim(),
      jobTitle: values.jobTitle.trim(),
      departmentId: Number(values.departmentId),
      hireDate: values.hireDate,
      status: values.status,
    });
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 style={{ fontSize: '1.08rem' }}>
          {isEdit ? 'Employee Information' : 'New Employee Details'}
        </h2>
      </div>

      <div className="card-body">
        {serverError && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="emp-name" className="form-label">
                Full Name *
              </label>
              <input
                id="emp-name"
                type="text"
                className={`form-input${fieldErrors.name ? ' input-error' : ''}`}
                value={values.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Alice Perera"
                maxLength={120}
                disabled={submitting}
                required
              />
              {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="emp-email" className="form-label">
                Email Address *
              </label>
              <input
                id="emp-email"
                type="email"
                className={`form-input${fieldErrors.email ? ' input-error' : ''}`}
                value={values.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="e.g., alice.perera@company.com"
                maxLength={150}
                disabled={submitting}
                required
              />
              {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="emp-job-title" className="form-label">
                Job Title *
              </label>
              <input
                id="emp-job-title"
                type="text"
                className={`form-input${fieldErrors.jobTitle ? ' input-error' : ''}`}
                value={values.jobTitle}
                onChange={(e) => handleChange('jobTitle', e.target.value)}
                placeholder="e.g., Senior Software Engineer"
                maxLength={100}
                disabled={submitting}
                required
              />
              {fieldErrors.jobTitle && <span className="form-error">{fieldErrors.jobTitle}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="emp-department" className="form-label">
                Department *
              </label>
              <select
                id="emp-department"
                className={`form-select${fieldErrors.departmentId ? ' input-error' : ''}`}
                value={values.departmentId}
                onChange={(e) => handleChange('departmentId', e.target.value)}
                disabled={submitting || departmentsLoading}
                required
              >
                <option value="">
                  {departmentsLoading ? 'Loading departments...' : 'Select a department'}
                </option>
                {departments.map((dept) => (
                  <option key={dept.departmentId} value={String(dept.departmentId)}>
                    {dept.departmentName}
                  </option>
                ))}
              </select>
              {fieldErrors.departmentId && (
                <span className="form-error">{fieldErrors.departmentId}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="emp-hire-date" className="form-label">
                Hire Date *
              </label>
              <input
                id="emp-hire-date"
                type="date"
                className={`form-input${fieldErrors.hireDate ? ' input-error' : ''}`}
                value={values.hireDate}
                onChange={(e) => handleChange('hireDate', e.target.value)}
                disabled={submitting}
                required
              />
              {fieldErrors.hireDate && <span className="form-error">{fieldErrors.hireDate}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="emp-status" className="form-label">
                Employment Status *
              </label>
              <select
                id="emp-status"
                className={`form-select${fieldErrors.status ? ' input-error' : ''}`}
                value={values.status}
                onChange={(e) => handleChange('status', e.target.value)}
                disabled={submitting}
                required
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
              {fieldErrors.status && <span className="form-error">{fieldErrors.status}</span>}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || departmentsLoading}
            >
              {submitting
                ? isEdit
                  ? 'Saving Changes...'
                  : 'Creating Employee...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
