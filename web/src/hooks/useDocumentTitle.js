import { useEffect } from 'react';

const APP_NAME = 'HR Directory';

// Give every view a distinct browser-tab title (WCAG 2.4.2 Page Titled).
// Pass undefined to leave the title to another component (e.g. an open side panel).
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (title !== undefined) {
      document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
    }
  }, [title]);
}
