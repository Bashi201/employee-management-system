import { Dialog } from 'radix-ui';
import { restoreFocus } from '../utils/focus.js';

const SHORTCUTS = [
  { keys: ['/'], action: 'Search employees' },
  { keys: ['N'], action: 'Add an employee' },
  { keys: ['?'], action: 'Show this list' },
  { keys: ['Esc'], action: 'Close a panel or dialog' },
];

/**
 * Lists the keyboard shortcuts and lets the user switch single-key shortcuts off (WCAG 2.1.4).
 * Opened with "?" or from the profile menu.
 */
export default function KeyboardShortcutsDialog({ open, onOpenChange, enabled, onEnabledChange, returnFocusRef }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="confirm-overlay" />
        <Dialog.Content className="confirm-dialog" onCloseAutoFocus={(event) => restoreFocus(event, returnFocusRef?.current)}>
          <Dialog.Title className="confirm-title">Keyboard shortcuts</Dialog.Title>
          <Dialog.Description className="confirm-text">
            Shortcuts work anywhere in the directory except while you are typing in a field.
          </Dialog.Description>

          <dl className="shortcut-list">
            {SHORTCUTS.map(({ keys, action }) => (
              <div key={action} className="shortcut-row">
                <dt>
                  {keys.map((key) => (
                    <kbd key={key} className="kbd">
                      {key}
                    </kbd>
                  ))}
                </dt>
                <dd>{action}</dd>
              </div>
            ))}
          </dl>

          <label className="shortcut-toggle">
            <input type="checkbox" checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} />
            Enable single-key shortcuts (/, N, ?)
          </label>

          <div className="confirm-actions">
            <Dialog.Close asChild>
              <button type="button" className="btn btn-primary">
                Done
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
