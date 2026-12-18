# Employee Directory Management System

A full-stack **Employee Directory** HR management application built with **React + Vite**, **Spring Boot**, **MySQL 8 / MariaDB**, and **Firebase Authentication**.

## Tech Stack

- **Frontend:** React 19, Vite, React Router DOM, Firebase Web SDK, CSS Design System
- **Backend:** Java 17+, Spring Boot 4.2, Spring WebMVC, Spring Data JPA, Bean Validation, Firebase Admin SDK, Maven Wrapper
- **Database:** MySQL 8+ (compatible with MariaDB 10.4+)
- **Authentication:** Firebase Authentication (Email/Password)

## Project Structure

```text
employee-directory/
├── api/          # Spring Boot REST API (Maven)
├── web/          # React + Vite frontend
├── db/           # MySQL schema, seed data, ER diagram, and reference queries
├── docs/         # QA and testing documentation
├── .gitignore    # Root Git ignore rules (.env, serviceAccountKey.json, build outputs)
└── README.md     # Project setup and reference guide
```

## Prerequisites

- **Java:** JDK 17 or higher
- **Node.js & npm:** Node.js 18+
- **Database:** MySQL 8.x (or MariaDB 10.4+)
- **Firebase Project:** A Firebase project with **Email/Password** authentication enabled, a **Service Account JSON key** (for `api/`), and a **Web App config** (for `web/`)
- **Maven Wrapper:** Included in `api/` (`mvnw.cmd` on Windows, `./mvnw` on macOS/Linux)

---

## Fresh-Clone Setup Guide

### 1. Database Setup (`db/`)

Ensure your MySQL / MariaDB server is running, then run the schema and seed scripts in order:

```bash
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
```

*(Optional)* Inspect reference queries in [db/queries.sql](db/queries.sql) and table relationships in [db/er-diagram.md](db/er-diagram.md).

### 2. Firebase Configuration

1. In the [Firebase Console](https://console.firebase.google.com/), open your project and enable **Authentication → Sign-in method → Email/Password**.
2. **Backend Service Account Key:**
   - Go to **Project Settings → Service accounts → Generate new private key**.
   - Save the downloaded JSON file locally as `api/serviceAccountKey.json` *(gitignored — never commit this file)*.
3. **Frontend Web App Config:**
   - Go to **Project Settings → General → Your apps → Web app** and copy your `firebaseConfig` values.

### 3. Environment Files

#### Backend (`api/.env`)

Copy the template and update with your local settings:

```bash
cp api/.env.example api/.env
```

Key variables in `api/.env`:
- `SERVER_PORT=8080`
- `CORS_ALLOWED_ORIGINS=http://localhost:5173`
- `DB_HOST=localhost`, `DB_PORT=3306`, `DB_NAME=employee_directory`, `DB_USERNAME=root`, `DB_PASSWORD=...`
- `FIREBASE_ENABLED=true`
- `FIREBASE_PROJECT_ID=your-firebase-project-id`
- `GOOGLE_APPLICATION_CREDENTIALS=serviceAccountKey.json`

#### Frontend (`web/.env`)

Copy the template and fill in your Firebase Web App values:

```bash
cp web/.env.example web/.env
```

Key variables in `web/.env`:
- `VITE_API_BASE_URL=http://localhost:8080`
- `VITE_FIREBASE_API_KEY=...`
- `VITE_FIREBASE_AUTH_DOMAIN=...`
- `VITE_FIREBASE_PROJECT_ID=...`
- `VITE_FIREBASE_STORAGE_BUCKET=...`
- `VITE_FIREBASE_MESSAGING_SENDER_ID=...`
- `VITE_FIREBASE_APP_ID=...`

---

## Running the Application

### Backend (`api/`)

From `employee-directory/api`:

- **Windows (PowerShell / CMD):**
  ```powershell
  .\mvnw.cmd spring-boot:run
  ```
- **macOS / Linux:**
  ```bash
  ./mvnw spring-boot:run
  ```

The API runs on `http://localhost:8080` by default.

### Frontend (`web/`)

From `employee-directory/web`:

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173`. Open it in your browser, register or sign in on `/login`, and manage the employee directory.

---

## Automated Tests & Code Checks

### Backend Automated Tests (`api/`)

Tests use an isolated in-memory **H2 database in MySQL compatibility mode** (`api/src/test/resources/application.properties`) with a mocked `FirebaseTokenVerifier`, so they run without requiring MySQL or `serviceAccountKey.json`:

```powershell
cd api
.\mvnw.cmd test
```

### Frontend Lint & Production Build (`web/`)

```bash
cd web
npm run lint
npm run build
```

For end-to-end manual QA steps, see [docs/manual-testing-checklist.md](docs/manual-testing-checklist.md).

---

## REST API Summary

All `/employees/**` and `/departments/**` endpoints require a valid Firebase ID token in the `Authorization: Bearer <token>` header (`OPTIONS` preflight requests are permitted without a token).

| Method | Endpoint | Description | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/employees` | List employees (optional `?name=` and `?departmentId=`) | `200 OK` | `400`, `401` |
| `GET` | `/employees/{id}` | Fetch a single employee profile with department | `200 OK` | `400`, `401`, `404` |
| `GET` | `/employees/{id}/changes` | Department and job-title change history for one employee, newest first | `200 OK` | `401`, `404` |
| `POST` | `/employees` | Create a new employee (normalized email; hire date cannot be in the future) | `201 Created` | `400`, `401`, `404`, `409` |
| `PUT` | `/employees/{id}` | Update employee; records `employee_change` if department or job title changed | `200 OK` | `400`, `401`, `404`, `409` |
| `DELETE` | `/employees/{id}` | Permanently delete an employee and their `employee_change` history | `204 No Content` | `401`, `404` |
| `GET` | `/departments` | List all departments sorted alphabetically | `200 OK` | `401` |
