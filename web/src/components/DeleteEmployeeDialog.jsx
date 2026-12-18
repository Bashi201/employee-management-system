import { useState } from 'react';
import { AlertDialog } from 'radix-ui';
import { toast } from 'sonner';
import { deleteEmployee } from '../services/api.js';
import { restoreFocus } from '../utils/focus.js';

/**
 * Confirmation dialog for permanently deleting an employee, shared by the list rows and the
 * side panel so the wording and behaviour are identical everywhere. Cancel gets initial focus.
 */
export default function DeleteEmployeeDialog({ employee, open, onOpenChange, onDeleted, returnFocusRef }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteEmployee(employee.employeeId);
      toast.success(`${employee.name} was deleted`);
      // Leave `deleting` set: the caller closes or unmounts us, so the button never re-enables
      onDeleted?.(employee);
    } catch (err) {
      setDeleting(false);
      onOpenChange(false);
      toast.error(`Couldn't delete ${employee.name}`, {
        description: err?.message || 'Please try again.',
      });
    }
  };

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !deleting) {
          onOpenChange(false);
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="confirm-overlay" />
        <AlertDialog.Content
          className="confirm-dialog"
          onCloseAutoFocus={(event) => {
            setDeleting(false);
            restoreFocus(event, returnFocusRef?.current);
          }}
        >
          <AlertDialog.Title className="confirm-title">Delete {employee?.name}?</AlertDialog.Title>
          <AlertDialog.Description className="confirm-text">
            This permanently removes the employee and their department and job-title change history.
            It cannot be undone. If they have only left the company, consider editing their status to
            Inactive instead.
          </AlertDialog.Description>
          <div className="confirm-actions">
            <AlertDialog.Cancel asChild>
              <button type="button" className="btn btn-outline" disabled={deleting}>
                Cancel
              </button>
            </AlertDialog.Cancel>
            {/* A plain button (not AlertDialog.Action) so the dialog stays open while deleting */}
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting && <span className="spinner" aria-hidden="true" />}
              {deleting ? 'Deleting…' : 'Delete employee'}
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
