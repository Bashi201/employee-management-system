// Radix dialogs opened from routes/state (no Radix Trigger) have nothing to return focus to.
// Use as onCloseAutoFocus: focus `element` if it is still on the page, otherwise <main>.
export function restoreFocus(event, element) {
  event.preventDefault();
  if (element?.isConnected && element !== document.body) {
    element.focus();
  } else {
    document.getElementById('main')?.focus();
  }
}
