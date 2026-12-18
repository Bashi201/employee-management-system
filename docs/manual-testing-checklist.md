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
- [ ] **Logout:** Clicking **Logout** in the sidebar footer signs out and redirects to `/login`.
- [ ] **Login Flow & Error Handling:**
  - Wrong password shows `"Invalid email or password."`
  - Valid credentials sign in and redirect to `/`.
- [ ] **Remember Me:** Signing in with it unticked ends the session when the tab is closed; ticked keeps the user signed in.
- [ ] **Forgotten Password:** Entering an email and clicking **Forgotten Password** shows a confirmation and Firebase sends a reset link.
- [ ] **Refresh Persistence:** Refreshing the browser (`F5`) while on `/` or `/employees/1` keeps the user signed in without flashing `/login`.

---

## 3. Employee Dashboard, Search & Department Filtering

- [ ] **Initial Load:** Dashboard renders summary cards (**Total Employees**, **Active**, **Inactive**), `SearchBox`, `DepartmentFilter`, `+ Add Employee` button, and the seeded employee list.
- [ ] **Department Dropdown:** `DepartmentFilter` displays **All Departments** plus all departments fetched from `GET /departments` in alphabetical order.
- [ ] **Search by Name:** Typing `"alice"` in `SearchBox` triggers `GET /employees?name=alice`, updating the list and summary cards; clicking **Clear** resets the search immediately.
- [ ] **Filter by Department:** Selecting a department triggers `GET /employees?departmentId=<id>` and shows only employees in that department.
- [ ] **Combined Search + Department Filter:** Typing `"a"` and selecting `Engineering` triggers `GET /employees?name=a&departmentId=1`, returning only matching employees in that department.
- [ ] **Reset Filters & Empty State:** Searching for a non-existent name (e.g., `"zzzz"`) shows the empty-results card with a **Clear Filters** button that restores all employees.

---

## 4. Employee Details, Create, Edit & Change History Audit

- [ ] **View Employee Details (`/employees/:id`):** Clicking an employee name or **View** displays ID, full name, email, job title, department, hire date, and green (`ACTIVE`) or grey (`INACTIVE`) badge, plus **Back to Dashboard** and **Edit Employee**.
- [ ] **Create Employee (`/employees/new`):**
  - Fill valid Name, Email, Job Title, Department, Hire Date, and Status (`ACTIVE`), then submit.
  - Verify `POST /employees` returns `201 Created` and navigates to the newly created employee's profile page.
  - Return to Dashboard and verify the new employee appears in the list.
- [ ] **Edit Non-Audit Fields (`/employees/:id/edit`):**
  - Update only Name or Status (keeping Department and Job Title unchanged) and save (`PUT /employees/{id}` returns `200 OK`).
  - Query MySQL (`SELECT * FROM employee_change WHERE employee_id = <id>;`) and confirm **no new row** was inserted.
- [ ] **Edit Department and/or Job Title:**
  - Change the employee's Department and/or Job Title and save (`200 OK`).
  - Verify the updated values appear on `/employees/:id` and the Dashboard.
  - Query MySQL (`SELECT * FROM employee_change WHERE employee_id = <id> ORDER BY changed_at DESC;`) and confirm a new `employee_change` row was recorded with accurate `old_department`, `new_department`, `old_job_title`, `new_job_title`, and `changed_at`.

---

## 5. Error Responses & Edge Cases

- [ ] **400 Client & Server Validation:** Submitting an empty form or malformed email highlights inline field errors before submission; sending invalid JSON directly to `POST /employees` returns `400 Bad Request` with `fieldErrors`.
- [ ] **409 Duplicate Email (Create):** Creating an employee with an existing email (including different casing, e.g. `ALICE.PERERA@company.com`) returns `409 Conflict` and displays the conflict message on the form.
- [ ] **409 Duplicate Email (Edit):** Editing an employee's email to match another employee's email returns `409 Conflict` and displays the conflict message.
- [ ] **404 Not Found:** Navigating to `/employees/99999` or `/employees/99999/edit` shows a clean `Employee not found` state with a **Back to Dashboard** link.
- [ ] **CORS Preflight:** `OPTIONS /employees` with `Origin: http://localhost:5173` succeeds (`200 OK`) with `Access-Control-Allow-Origin: http://localhost:5173`.

---

## 6. Responsive UI & Layout

- [ ] **Desktop (`>= 1024px`):** Persistent dark navy sidebar on the left, 3-column summary cards, inline filter toolbar, and full employee data table.
- [ ] **Tablet (`~800px`):** Summary cards and filter bar wrap cleanly without horizontal overflow.
- [ ] **Mobile (`<= 768px`):** Top bar appears with **Menu** toggle opening the sidebar drawer; employee table switches to stacked `<EmployeeCard />` cards; detail and form grids collapse cleanly to 1 column.
