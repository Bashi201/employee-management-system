# Manual Testing Checklist — Employee Directory System

Use this checklist to perform end-to-end QA across authentication, CRUD operations, combined search and filtering, `employee_change` audit logging, API error handling, and responsive UI behavior.

---

## 1. Environment Pre-Flight

- [ ] MySQL 8 / MariaDB server is running and `db/schema.sql` + `db/seed.sql` have been executed.
- [ ] `api/.env` is configured with valid DB credentials, `CORS_ALLOWED_ORIGINS=http://localhost:5173`, `FIREBASE_PROJECT_ID`, and `GOOGLE_APPLICATION_CREDENTIALS` pointing to the local service account JSON file.
- [ ] `web/.env` is configured with `VITE_API_BASE_URL=http://localhost:8080` and valid `VITE_FIREBASE_*` Web App keys.
- [ ] Spring Boot backend is running (`http://localhost:8080`) and Vite frontend is running (`http://localhost:5173`).

---

## 2. Authentication & Route Protection

- [ ] **Unauthenticated Redirect:** Visiting `/`, `/employees`, `/employees/new`, `/employees/1`, or `/employees/1/edit` while logged out redirects to `/login`.
- [ ] **Backend 401 Enforcement:** Calling `GET http://localhost:8080/employees` or `GET http://localhost:8080/departments` without an `Authorization: Bearer <token>` header (or with an invalid token) returns `401 Unauthorized` JSON.
- [ ] **Registration Flow:** On `/login`, click **Create one here**, enter a valid email and password (`>= 6` chars), and confirm registration creates the user in Firebase and redirects to `/`.
- [ ] **Registration Validation Errors:**
  - Submitting mismatched passwords shows `"Passwords do not match."`
  - Submitting an existing email triggers Firebase `auth/email-already-in-use` error message.
  - Submitting a weak password (`< 6` chars) shows a clear password length error.
- [ ] **Sign Out:** Clicking the account card at the bottom of the sidebar (avatar, name, email) opens a menu above it showing the signed-in email; choosing **Sign out** signs out and redirects to `/login`.
- [ ] **Login Flow & Error Handling:**
  - Wrong password shows `"Invalid email or password."`
  - Valid credentials sign in and redirect to `/`.
- [ ] **Remember Me:** Signing in with it unticked ends the session when the tab is closed; ticked keeps the user signed in.
- [ ] **Forgotten Password:** Entering an email and clicking **Forgotten Password** shows a confirmation and Firebase sends a reset link.
- [ ] **Refresh Persistence:** Refreshing the browser (`F5`) while on `/employees` or `/employees/1` (panel open) keeps the user signed in without flashing `/login`.

---

## 3. Employee Dashboard, Search & Department Filtering

- [ ] **Top Bar:** A sticky top bar shows the current date and time (updating each minute) and a profile icon with your initials. On mobile it also shows the menu button and page name.
- [ ] **Initial Load:** Visiting `/` redirects to `/employees`. The dashboard renders summary cards (**Total employees**, **Active**, **Inactive**), `SearchBox`, `DepartmentFilter`, a single **Add employee** button (page header only — not in the sidebar), and the seeded employee list.
- [ ] **Department Dropdown:** `DepartmentFilter` displays **All Departments** plus all departments fetched from `GET /departments` in alphabetical order.
- [ ] **Search by Name:** Typing `"alice"` in `SearchBox` triggers `GET /employees?name=alice`, updating the list and summary cards; clicking **Clear** resets the search immediately.
- [ ] **Filter by Department:** Selecting a department triggers `GET /employees?departmentId=<id>` and shows only employees in that department.
- [ ] **Combined Search + Department Filter:** Typing `"a"` and selecting `Engineering` triggers `GET /employees?name=a&departmentId=1`, returning only matching employees in that department.
- [ ] **Clear Filters & Empty State:** Searching for a non-existent name (e.g., `"zzzz"`) shows the empty-results card with a **Clear filters** button that restores all employees. The toolbar button uses the same **Clear filters** label.
- [ ] **Refetch Without Flicker:** Changing filters keeps the previous rows visible (dimmed) until the new results arrive; the skeleton appears only on first load.
- [ ] **Loading Skeleton:** On first load (throttle the network in DevTools) the placeholder has the same columns and row height as the real table, so nothing jumps when data arrives.
- [ ] **Status Filter:** Choosing **Active** or **Inactive** shows only those employees; the summary cards keep counting both statuses.
- [ ] **Filters in the URL:** Search, department, status, sort and page appear in the address bar (e.g. `/employees?q=al&dept=1&status=ACTIVE`). Refreshing, using Back, or opening the link in a new tab restores the same view. Opening and closing an employee panel returns to the same filtered, sorted page.
- [ ] **Sortable Columns:** Name, Department, Hire date and Status headers sort when clicked; clicking again reverses the order. The arrow icon and the header's `aria-sort` show the active column. The default is Hire date, newest first.
- [ ] **Pagination:** With more than 10 matching employees, a bar shows "Showing 1–10 of N", a rows-per-page choice (10/25/50) and Previous/Next. Changing a filter or sort returns to page 1. Deleting the last row on the last page moves to the new last page.
- [ ] **Sticky Header:** On a page of 50 rows, the navy table header stays visible while scrolling the table.

---

## 4. Employee Side Panel: View, Create, Edit, Delete & Change History Audit

- [ ] **View Employee (`/employees/:id`):** Clicking an employee name or the row's eye (**View**) button slides a side panel in from the right over the list. A profile header shows a cover band, an initials avatar placeholder, name, job title, an **Active**/**Inactive** badge and the ID chip. Below, icon tiles show email (with a working copy button and "Email address copied" toast), department, a readable hire date (e.g. `14 Mar 2022`) and time at the company (e.g. `2 yrs 9 mos`). The footer has exactly two actions: **Delete** and **Edit**.
- [ ] **Panel Closing:** ✕, `Esc` and clicking the dimmed backdrop all close the panel and return to `/employees`; keyboard focus returns to the name link that opened it. Reloading `/employees/:id` reopens the panel.
- [ ] **Row Actions:** Each table row and mobile card shows an avatar and three icon buttons with tooltips and unique accessible names: **View {name}** (opens the panel), **Edit {name}** (opens it in edit mode) and **Delete {name}** (opens the same delete confirmation as the panel; after deleting, the row disappears and focus moves to the main content).
- [ ] **Create Employee (`/employees/new`):**
  - Fill valid Name, Email, Job Title, Department, Hire Date, and Status (`ACTIVE`), then submit.
  - Verify `POST /employees` returns `201 Created`, a **"Employee added: {name}"** toast appears, and the panel switches to view mode for the new record.
  - Verify the new employee appears in the list behind the panel without a page reload.
- [ ] **Edit Non-Audit Fields (`/employees/:id/edit`):**
  - Update only Name or Status (keeping Department and Job Title unchanged) and save (`PUT /employees/{id}` returns `200 OK`); a **"Changes saved for {name}"** toast appears.
  - Query MySQL (`SELECT * FROM employee_change WHERE employee_id = <id>;`) and confirm **no new row** was inserted.
- [ ] **Edit Department and/or Job Title:**
  - Change the employee's Department and/or Job Title and save (`200 OK`).
  - Verify the updated values appear in the panel and in the list row behind it.
  - Query MySQL (`SELECT * FROM employee_change WHERE employee_id = <id> ORDER BY changed_at DESC;`) and confirm a new `employee_change` row was recorded with accurate `old_department`, `new_department`, `old_job_title`, `new_job_title`, and `changed_at`.
- [ ] **History Timeline:** The profile panel's **History** section lists department and job-title changes newest first (date and time, "old → new"), or "No department or job-title changes recorded yet". After saving a department or job-title change, the new entry appears without a reload. `GET /employees/{id}/changes` returns the same rows (`404` for an unknown id).
- [ ] **Unsaved Changes Guard:** In add or edit mode, change a field then press `Esc` (or ✕, backdrop, **Cancel**). A **Discard unsaved changes?** dialog appears with **Keep editing** focused. **Keep editing** returns to the form with edits intact; **Discard changes** closes it. With no edits, the panel closes immediately.
- [ ] **Delete Employee:**
  - In view mode click **Delete**. A confirmation dialog titled **Delete {name}?** appears, warns that change history is erased, and suggests setting status to Inactive instead. **Cancel** has initial focus.
  - Click **Delete employee**: `DELETE /employees/{id}` returns `204 No Content`, a **"{name} was deleted"** toast appears, the panel closes and the row disappears.
  - Query MySQL (`SELECT * FROM employee_change WHERE employee_id = <id>;`) and confirm **0 rows** remain.
  - With the API stopped, a failed delete shows a **"Couldn't delete {name}"** error toast and the record stays.

---

## 5. Error Responses & Edge Cases

- [ ] **Future Hire Date:** The date picker does not offer future dates; typing one shows "Hire date cannot be in the future." and the API rejects it with `400` and `fieldErrors.hireDate`.
- [ ] **Validate on Leave:** Changing a field to an invalid value (e.g. `bad-email`) and tabbing away shows its error immediately; tabbing through an untouched empty form shows no errors until submit.
- [ ] **400 Client & Server Validation:** Submitting an empty form or malformed email highlights inline field errors before submission and moves focus to the first invalid field; sending invalid JSON directly to `POST /employees` returns `400 Bad Request` with `fieldErrors`.
- [ ] **409 Duplicate Email (Create):** Creating an employee with an existing email (including different casing, e.g. `ALICE.PERERA@company.com`) returns `409 Conflict`, displays the conflict message under the Email field, and shows a **"Couldn't add employee"** error toast.
- [ ] **409 Duplicate Email (Edit):** Editing an employee's email to match another employee's email returns `409 Conflict` and displays the conflict message.
- [ ] **404 Not Found:** Navigating to `/employees/99999` or `/employees/99999/edit` opens the panel titled **Employee not found**; ✕ or `Esc` returns to the list. `DELETE /employees/99999` returns `404`.
- [ ] **CORS Preflight:** `OPTIONS /employees` with `Origin: http://localhost:5173` succeeds (`200 OK`) with `Access-Control-Allow-Origin: http://localhost:5173`.

---

## 6. Responsive UI & Layout

- [ ] **Desktop (`>= 1024px`):** Persistent dark navy sidebar on the left, 3-column summary cards, inline filter toolbar, and full employee data table.
- [ ] **Tablet (`~800px`):** Summary cards and filter bar wrap cleanly without horizontal overflow.
- [ ] **Mobile (`<= 768px`):** Top bar appears with **Menu** toggle opening the sidebar drawer; employee table switches to stacked `<EmployeeCard />` cards; the side panel fills the full width. `Esc` closes the menu drawer and returns focus to **Menu**.

---

## 7. Accessibility (WCAG 2.2 AA) & Notifications

- [ ] **Skip Link:** Pressing `Tab` once on `/employees` reveals **Skip to main content**; activating it moves focus to the main region.
- [ ] **Focus Visibility:** Tabbing through the sidebar, toolbar, table, panel and dialogs shows a clear focus ring on every control.
- [ ] **Keyboard Only:** Every action (search, filter, open panel, edit, save, delete, confirm, close) can be completed without a mouse; focus is trapped inside the open panel/dialog.
- [ ] **Screen Reader:** Inputs announce their visible labels; invalid fields announce their error message; result counts ("12 employees found") are announced after searching; toasts are announced.
- [ ] **Page Titles:** The browser tab reads `Employees · HR Directory`, `{name} · HR Directory`, `Edit {name} · HR Directory` or `Add employee · HR Directory` as appropriate.
- [ ] **Reduced Motion:** With the OS "reduce motion" setting on, the panel appears without the slide animation.
- [ ] **Toasts:** Appear top-right, pause while hovered or focused, can be dismissed with ✕, and `Alt+T` moves focus to them.
- [ ] **Keyboard Shortcuts:** On the directory, `/` focuses search, `N` opens **Add employee** and `?` opens the shortcuts list (also reachable from the profile menu → **Keyboard shortcuts**). Shortcuts do nothing while typing in a field or while a panel or dialog is open. Unticking **Enable single-key shortcuts** turns them off, and the choice survives a reload (WCAG 2.1.4).
- [ ] **Dark Mode:** The moon button in the top bar switches to dark mode (sun icon switches back); screen readers announce "Dark mode, toggle button, pressed". The choice survives a reload with no white flash; with no choice made, the app follows the operating system theme. Panels, dialogs, menus and toasts follow the theme; the login page always stays light.
