import { useRef } from 'react';
import { ChevronDown, Keyboard, LogOut } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import EmployeeAvatar from './EmployeeAvatar.jsx';

/**
 * Profile icon in the top bar. Opens a menu showing who is signed in, with Sign out.
 * Radix DropdownMenu gives arrow-key navigation, Esc to close and focus return.
 */
export default function ProfileMenu({ userEmail, onSignOut, onShowShortcuts = null }) {
  // When the menu hands off to the shortcuts dialog, don't pull focus back to the trigger
  const openingDialogRef = useRef(false);
  const triggerRef = useRef(null);
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button ref={triggerRef} type="button" className="profile-trigger" aria-label={`Account menu for ${userEmail}`}>
          <EmployeeAvatar name={userEmail} size="sm" />
          <span className="profile-trigger-name">{userEmail.split('@')[0]}</span>
          <ChevronDown aria-hidden="true" size={16} className="profile-trigger-chevron" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="menu"
          align="end"
          sideOffset={8}
          onCloseAutoFocus={(event) => {
            if (openingDialogRef.current) {
              event.preventDefault();
              openingDialogRef.current = false;
            }
          }}
        >
          <DropdownMenu.Label className="menu-label">
            <EmployeeAvatar name={userEmail} size="md" />
            <span className="menu-user">
              <span className="menu-user-caption">Signed in as</span>
              <span className="menu-user-email">{userEmail}</span>
            </span>
          </DropdownMenu.Label>
          {typeof onShowShortcuts === 'function' && (
            <>
              <DropdownMenu.Separator className="menu-separator" />
              <DropdownMenu.Item
                className="menu-item"
                onSelect={() => {
                  openingDialogRef.current = true;
                  onShowShortcuts(triggerRef.current);
                }}
              >
                <Keyboard aria-hidden="true" size={16} />
                Keyboard shortcuts
              </DropdownMenu.Item>
            </>
          )}
          {typeof onSignOut === 'function' && (
            <>
              <DropdownMenu.Separator className="menu-separator" />
              <DropdownMenu.Item className="menu-item" onSelect={onSignOut}>
                <LogOut aria-hidden="true" size={16} />
                Sign out
              </DropdownMenu.Item>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
