import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { AlertDialog, Dialog } from 'radix-ui';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useEmployeeLinks from '../hooks/useEmployeeLinks.js';
import { createEmployee, getDepartments, getEmployeeById, updateEmployee } from '../services/api.js';
import { restoreFocus } from '../utils/focus.js';
import DeleteEmployeeDialog from './DeleteEmployeeDialog.jsx';
import EmployeeAvatar from './EmployeeAvatar.jsx';
import EmployeeDetails from './EmployeeDetails.jsx';
import EmployeeForm from './EmployeeForm.jsx';
import { FormSkeleton, ProfileBodySkeleton, ProfileHeaderSkeleton } from './Skeletons.jsx';
import StatusBadge from './StatusBadge.jsx';

const FORM_ID = 'employee-panel-form';

// Clicks on a toast (e.g. its close button) must not count as "outside" and close the panel
function ignoreToastInteraction(event) {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) {
    event.preventDefault();
  }
}

/**
 * Slide-in side panel for viewing, adding and editing one employee. It is URL-backed
 * (/employees/new, /employees/:id, /employees/:id/edit), so it can be bookmarked and the
 * directory stays visible and mounted behind it. Radix Dialog supplies the focus trap,
 * Esc handling, aria-modal and focus return.
 */
export default function EmployeePanel({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refresh } = useOutletContext();
  // Every panel link keeps the directory's ?search/filter/sort/page so closing returns to the same view
  const links = useEmployeeLinks();

  const isCreate = mode === 'create';
  const isEdit = mode === 'edit';
  const isForm = isCreate || isEdit;

  const [reloadNonce, setReloadNonce] = useState(0);
  const [employeeState, setEmployeeState] = useState({
    data: null,
    error: '',
    errorStatus: null,
    loadedKey: null,
  });
  const [departmentsState, setDepartmentsState] = useState({ data: [], loaded: false, error: '' });

  // Remember what opened the panel (captured on first render, before Radix moves focus)
  const [openerElement] = useState(() => document.activeElement);
  const deleteButtonRef = useRef(null);
  const leaveReturnRef = useRef(null);

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Reset per-mode state when switching between view / edit / create without remounting
  const modeKey = `${mode}|${id ?? 'new'}`;
  const [prevModeKey, setPrevModeKey] = useState(modeKey);
  if (prevModeKey !== modeKey) {
    setPrevModeKey(modeKey);
    setServerError('');
    setServerFieldErrors(null);
    setDirty(false);
    setLeaveTarget(null);
    setConfirmDelete(false);
    setSubmitting(false);
  }

  const requestKey = isCreate ? null : `${id}|${reloadNonce}`;
  const loading = !isCreate && employeeState.loadedKey !== requestKey;
  const employee = isCreate || loading ? null : employeeState.data;
  const loadError = isCreate || loading ? '' : employeeState.error;

  // Load the employee (skipped when adding a new one)
  useEffect(() => {
    if (isCreate) {
      return undefined;
    }
    const controller = new AbortController();
    getEmployeeById(id, { signal: controller.signal })
      .then((data) => {
        setEmployeeState({ data, error: '', errorStatus: null, loadedKey: requestKey });
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setEmployeeState({
            data: null,
            error: err?.message || 'Unable to load employee details.',
            errorStatus: err?.status ?? null,
            loadedKey: requestKey,
          });
        }
      });
    return () => controller.abort();
  }, [id, isCreate, requestKey]);

  // Departments are only needed by the form; load them once per panel
  useEffect(() => {
    if (!isForm || departmentsState.loaded) {
      return undefined;
    }
    const controller = new AbortController();
    getDepartments({ signal: controller.signal })
      .then((data) =>
        setDepartmentsState({ data: Array.isArray(data) ? data : [], loaded: true, error: '' }),
      )
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setDepartmentsState({
            data: [],
            loaded: true,
            error: err?.message || 'Unable to load departments.',
          });
        }
      });
    return () => controller.abort();
  }, [isForm, departmentsState.loaded]);

  let documentTitle = 'Employee';
  if (isCreate) {
    documentTitle = 'Add employee';
  } else if (employee) {
    documentTitle = isEdit ? `Edit ${employee.name}` : employee.name;
  }
  useDocumentTitle(documentTitle);

  // Start keyboard users on the first field whenever a form appears (also when switching view -> edit)
  const formReady = isForm && (isCreate || Boolean(employee));
  useEffect(() => {
    if (formReady) {
      document.getElementById('emp-name')?.focus();
    }
  }, [formReady, modeKey]);

  const busy = submitting;

  // ✕, Esc, outside click and Cancel all pass through here so unsaved edits are not lost by accident
  const requestLeave = (target) => {
    if (busy) {
      return;
    }
    if (isForm && dirty) {
      leaveReturnRef.current = document.activeElement;
      setLeaveTarget(target);
      return;
    }
    navigate(target);
  };

  const handleClearServerFieldError = (field) => {
    setServerFieldErrors((prev) => {
      if (!prev || !prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Create (POST) or update (PUT), then notify and show the saved record in view mode
  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors(null);
    try {
      const saved = isEdit ? await updateEmployee(id, payload) : await createEmployee(payload);
      refresh();
      toast.success(isEdit ? `Changes saved for ${saved.name}` : `Employee added: ${saved.name}`);
      // Prime the view with the server's response so it renders immediately (no loading flash)
      setEmployeeState({
        data: saved,
        error: '',
        errorStatus: null,
        loadedKey: `${saved.employeeId}|${reloadNonce}`,
      });
      setDirty(false);
      navigate(links.view(saved.employeeId), { replace: true });
    } catch (err) {
      // Map 400 fieldErrors or 409 duplicate-email conflict back to the form inputs
      const message = err?.message || 'Failed to save employee.';
      setServerError(message);
      if (err?.status === 400 && err?.fieldErrors) {
        setServerFieldErrors(err.fieldErrors);
      } else if (err?.status === 409) {
        setServerFieldErrors({ email: message });
      }
      toast.error(isEdit ? "Couldn't save changes" : "Couldn't add employee", { description: message });
      setSubmitting(false);
    }
  };

  // Header copy for each state; Dialog.Title is always present so the panel always has a name
  let title;
  let description;
  if (isCreate) {
    title = 'Add employee';
    description = 'Create a new employee profile and assign a department.';
  } else if (loading) {
    title = 'Loading employee…';
    description = 'Fetching the employee record.';
  } else if (loadError) {
    title = employeeState.errorStatus === 404 ? 'Employee not found' : "Couldn't load employee";
    description =
      employeeState.errorStatus === 404
        ? `No employee exists with ID ${id}. They may have been deleted.`
        : 'Something went wrong while loading this record.';
  } else {
    title = isEdit ? `Edit ${employee.name}` : employee.name;
    description = isEdit ? 'Update details, department or job title.' : employee.jobTitle;
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          requestLeave(links.list);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="panel-overlay" />
        <Dialog.Content
          className="panel"
          onCloseAutoFocus={(event) => restoreFocus(event, openerElement)}
          onPointerDownOutside={ignoreToastInteraction}
          onInteractOutside={ignoreToastInteraction}
        >
          {!isForm && loading ? (
            // Profile-shaped placeholder; the visually hidden title keeps the dialog named
            <header className="profile-hero">
              <Dialog.Title className="sr-only">{title}</Dialog.Title>
              <Dialog.Description className="sr-only">{description}</Dialog.Description>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn icon-btn-on-dark profile-close" aria-label="Close panel">
                  <X aria-hidden="true" size={20} />
                </button>
              </Dialog.Close>
              <ProfileHeaderSkeleton />
            </header>
          ) : !isForm && employee ? (
            // Profile header: cover band with the avatar overlapping it; name and details sit below
            <header className="profile-hero">
              <div className="profile-cover" aria-hidden="true" />
              <Dialog.Close asChild>
                <button type="button" className="icon-btn icon-btn-on-dark profile-close" aria-label="Close panel">
                  <X aria-hidden="true" size={20} />
                </button>
              </Dialog.Close>
              <div className="profile-identity">
                <EmployeeAvatar name={employee.name} size="xl" className="profile-avatar" />
                <div className="profile-heading">
                  <Dialog.Title className="profile-name">{employee.name}</Dialog.Title>
                  <Dialog.Description className="profile-role">{employee.jobTitle}</Dialog.Description>
                  <div className="profile-tags">
                    <StatusBadge status={employee.status} />
                    <span className="chip">ID #{employee.employeeId}</span>
                  </div>
                </div>
              </div>
            </header>
          ) : (
            <header className="panel-header">
              <div className="panel-heading">
                <Dialog.Title className="panel-title">{title}</Dialog.Title>
                <Dialog.Description className="panel-description">{description}</Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button type="button" className="icon-btn" aria-label="Close panel" disabled={busy}>
                  <X aria-hidden="true" size={20} />
                </button>
              </Dialog.Close>
            </header>
          )}

          <div className="panel-body" aria-busy={busy || loading}>
            {loading && (isForm ? <FormSkeleton /> : <ProfileBodySkeleton />)}

            {loadError && (
              <div className="alert alert-error" role="alert">
                {employeeState.errorStatus === 404
                  ? 'This record is no longer in the directory.'
                  : loadError}
              </div>
            )}

            {!isForm && employee && <EmployeeDetails employee={employee} />}

            {isForm && departmentsState.error && (
              <div className="alert alert-error alert-with-action" role="alert">
                <span>Departments couldn't be loaded: {departmentsState.error}</span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setDepartmentsState({ data: [], loaded: false, error: '' })}
                >
                  Retry
                </button>
              </div>
            )}

            {isForm && (isCreate || employee) && (
              <EmployeeForm
                key={modeKey}
                formId={FORM_ID}
                initialValues={employee}
                departments={departmentsState.data}
                departmentsLoading={!departmentsState.loaded}
                submitting={submitting}
                serverError={serverError}
                serverFieldErrors={serverFieldErrors}
                onClearServerFieldError={handleClearServerFieldError}
                onDirtyChange={setDirty}
                onSubmit={handleSubmit}
              />
            )}
          </div>

          {/* One set of actions per mode, always in the same place */}
          {loadError && employeeState.errorStatus !== 404 && (
            <footer className="panel-footer">
              <span />
              <button type="button" className="btn btn-outline" onClick={() => setReloadNonce((n) => n + 1)}>
                Retry
              </button>
            </footer>
          )}

          {!isForm && employee && (
            <footer className="panel-footer">
              <button
                ref={deleteButtonRef}
                type="button"
                className="btn btn-danger-outline"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 aria-hidden="true" size={16} />
                Delete
              </button>
              <Link to={links.edit(employee.employeeId)} className="btn btn-primary">
                <Pencil aria-hidden="true" size={16} />
                Edit
              </Link>
            </footer>
          )}

          {isForm && (isCreate || employee) && (
            <footer className="panel-footer">
              <span />
              <div className="panel-footer-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => requestLeave(isEdit ? links.view(id) : links.list)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form={FORM_ID}
                  className="btn btn-primary"
                  disabled={submitting || !departmentsState.loaded || Boolean(departmentsState.error)}
                >
                  {submitting && <span className="spinner" aria-hidden="true" />}
                  {submitting
                    ? isEdit
                      ? 'Saving…'
                      : 'Creating…'
                    : isEdit
                      ? 'Save changes'
                      : 'Create employee'}
                </button>
              </div>
            </footer>
          )}

          {/* Error prevention: confirm before throwing away unsaved edits */}
          <AlertDialog.Root open={leaveTarget !== null} onOpenChange={(open) => !open && setLeaveTarget(null)}>
            <AlertDialog.Portal>
              <AlertDialog.Overlay className="confirm-overlay" />
              <AlertDialog.Content
                className="confirm-dialog"
                onCloseAutoFocus={(event) => restoreFocus(event, leaveReturnRef.current)}
              >
                <AlertDialog.Title className="confirm-title">Discard unsaved changes?</AlertDialog.Title>
                <AlertDialog.Description className="confirm-text">
                  The changes you made to this form will be lost.
                </AlertDialog.Description>
                <div className="confirm-actions">
                  <AlertDialog.Cancel asChild>
                    <button type="button" className="btn btn-outline">
                      Keep editing
                    </button>
                  </AlertDialog.Cancel>
                  <AlertDialog.Action asChild>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => {
                        const target = leaveTarget;
                        setDirty(false);
                        setLeaveTarget(null);
                        navigate(target);
                      }}
                    >
                      Discard changes
                    </button>
                  </AlertDialog.Action>
                </div>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>

          {employee && (
            <DeleteEmployeeDialog
              employee={employee}
              open={confirmDelete}
              onOpenChange={setConfirmDelete}
              returnFocusRef={deleteButtonRef}
              onDeleted={() => {
                refresh();
                navigate(links.list, { replace: true });
              }}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
