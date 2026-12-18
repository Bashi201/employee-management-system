import { useEffect, useMemo, useRef, useState } from 'react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Field order drives "focus the first invalid field" after a failed submit
const FIELD_ORDER = ['name', 'email', 'jobTitle', 'departmentId', 'hireDate', 'status'];
const FIELD_IDS = {
  name: 'emp-name',
  email: 'emp-email',
  jobTitle: 'emp-job-title',
  departmentId: 'emp-department',
  hireDate: 'emp-hire-date',
  status: 'emp-status',
};

// Today's date as YYYY-MM-DD in the user's local time zone (what <input type="date"> uses)
function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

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
    errors.email = 'Enter a valid email address, for example name@company.com.';
  } else if (trimmedEmail.length > 150) {
    errors.email = 'Email must be at most 150 characters.';
  }

  if (!trimmedTitle) {
    errors.jobTitle = 'Job title is required.';
  } else if (trimmedTitle.length > 100) {
    errors.jobTitle = 'Job title must be at most 100 characters.';
  }

  if (!values.departmentId) {
    errors.departmentId = 'Select a department.';
  }

  if (!values.hireDate) {
    errors.hireDate = 'Hire date is required.';
  } else if (values.hireDate > todayIso()) {
    errors.hireDate = 'Hire date cannot be in the future.';
  }

  if (values.status !== 'ACTIVE' && values.status !== 'INACTIVE') {
    errors.status = 'Choose Active or Inactive.';
  }

  return errors;
}

// Visible "(required)" hint so required fields are not signalled by an asterisk alone
function RequiredHint() {
  return <span className="form-required"> (required)</span>;
}

/**
 * Controlled employee form. It renders no action buttons of its own: the side panel's footer
 * submits it through the `form={formId}` attribute, so each action appears exactly once.
 */
export default function EmployeeForm({
  formId,
  initialValues = null,
  departments = [],
  departmentsLoading = false,
  submitting = false,
  serverError = '',
  serverFieldErrors = null,
  onClearServerFieldError = null,
  onDirtyChange = null,
  onSubmit,
}) {
  const initial = useMemo(() => buildInitialValues(initialValues), [initialValues]);
  const [values, setValues] = useState(initial);
  const [clientErrors, setClientErrors] = useState({});
  const formRef = useRef(null);

  // Merge server and client errors (client errors take priority as user edits)
  const fieldErrors = {
    ...(serverFieldErrors || {}),
    ...clientErrors,
  };

  // Tell the panel whether there are unsaved edits, so it can guard against losing them
  const isDirty = FIELD_ORDER.some((field) => values[field] !== initial[field]);
  useEffect(() => {
    if (typeof onDirtyChange === 'function') {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  // When the server rejects fields, move focus to the first one so it is announced
  useEffect(() => {
    if (serverFieldErrors) {
      focusFirstInvalid(serverFieldErrors);
    }
  }, [serverFieldErrors]);

  function focusFirstInvalid(errors) {
    const first = FIELD_ORDER.find((field) => errors[field]);
    if (first) {
      formRef.current?.querySelector(`#${FIELD_IDS[first]}`)?.focus();
    }
  }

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

  // Check a field when the user leaves it, but only once they have changed it, so tabbing
  // through an empty form doesn't raise errors early
  const handleBlur = (field) => {
    if (values[field] === initial[field]) {
      return;
    }
    const message = validateValues(values)[field];
    setClientErrors((prev) => {
      if ((prev[field] || undefined) === message) {
        return prev;
      }
      const next = { ...prev };
      if (message) {
        next[field] = message;
      } else {
        delete next[field];
      }
      return next;
    });
  };

  // Validate locally first, then pass trimmed payload + numeric departmentId to parent
  const handleSubmit = (event) => {
    event.preventDefault();

    const validationErrors = validateValues(values);
    if (Object.keys(validationErrors).length > 0) {
      setClientErrors(validationErrors);
      focusFirstInvalid(validationErrors);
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

  // Shared a11y wiring: invalid state plus a link from the input to its error message
  const fieldProps = (field) => {
    const id = FIELD_IDS[field];
    const hasError = Boolean(fieldErrors[field]);
    return {
      id,
      'aria-invalid': hasError || undefined,
      'aria-describedby': hasError ? `${id}-error` : undefined,
      'aria-required': true,
      disabled: submitting,
      onBlur: () => handleBlur(field),
    };
  };

  const errorText = (field) =>
    fieldErrors[field] ? (
      <span id={`${FIELD_IDS[field]}-error`} className="form-error">
        {fieldErrors[field]}
      </span>
    ) : null;

  return (
    <form id={formId} ref={formRef} onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="alert alert-error form-server-error" role="alert">
          {serverError}
        </div>
      )}

      <div className="form-grid">
        <div className="form-group">
          <label htmlFor={FIELD_IDS.name} className="form-label">
            Full name
            <RequiredHint />
          </label>
          <input
            {...fieldProps('name')}
            type="text"
            autoComplete="name"
            className={`form-input${fieldErrors.name ? ' input-error' : ''}`}
            value={values.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="e.g., Alice Perera"
            maxLength={120}
          />
          {errorText('name')}
        </div>

        <div className="form-group">
          <label htmlFor={FIELD_IDS.email} className="form-label">
            Email address
            <RequiredHint />
          </label>
          <input
            {...fieldProps('email')}
            type="email"
            autoComplete="email"
            className={`form-input${fieldErrors.email ? ' input-error' : ''}`}
            value={values.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="e.g., alice.perera@company.com"
            maxLength={150}
          />
          {errorText('email')}
        </div>

        <div className="form-group">
          <label htmlFor={FIELD_IDS.jobTitle} className="form-label">
            Job title
            <RequiredHint />
          </label>
          <input
            {...fieldProps('jobTitle')}
            type="text"
            autoComplete="organization-title"
            className={`form-input${fieldErrors.jobTitle ? ' input-error' : ''}`}
            value={values.jobTitle}
            onChange={(e) => handleChange('jobTitle', e.target.value)}
            placeholder="e.g., Senior Software Engineer"
            maxLength={100}
          />
          {errorText('jobTitle')}
        </div>

        <div className="form-group">
          <label htmlFor={FIELD_IDS.departmentId} className="form-label">
            Department
            <RequiredHint />
          </label>
          <select
            {...fieldProps('departmentId')}
            className={`form-select${fieldErrors.departmentId ? ' input-error' : ''}`}
            value={values.departmentId}
            onChange={(e) => handleChange('departmentId', e.target.value)}
            disabled={submitting || departmentsLoading}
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
          {errorText('departmentId')}
        </div>

        <div className="form-group">
          <label htmlFor={FIELD_IDS.hireDate} className="form-label">
            Hire date
            <RequiredHint />
          </label>
          <input
            {...fieldProps('hireDate')}
            type="date"
            max={todayIso()}
            className={`form-input${fieldErrors.hireDate ? ' input-error' : ''}`}
            value={values.hireDate}
            onChange={(e) => handleChange('hireDate', e.target.value)}
          />
          {errorText('hireDate')}
        </div>

        <div className="form-group">
          <label htmlFor={FIELD_IDS.status} className="form-label">
            Employment status
            <RequiredHint />
          </label>
          <select
            {...fieldProps('status')}
            className={`form-select${fieldErrors.status ? ' input-error' : ''}`}
            value={values.status}
            onChange={(e) => handleChange('status', e.target.value)}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          {errorText('status')}
        </div>
      </div>
    </form>
  );
}
