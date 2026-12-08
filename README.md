# Employee Directory

A full-stack **Employee Directory** application for an HR management system, structured with separate frontend, backend, and database script directories so each layer can be developed and run independently.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Java 17+, Spring Boot, Spring Web, Spring Data JPA, Bean Validation, Maven
- **Database:** MySQL 8
- **Authentication:** Firebase Authentication *(to be integrated in a later phase)*

## Project Structure

```text
employee-directory/
├── api/          # Spring Boot backend project (Maven)
├── web/          # React + Vite frontend project
├── db/           # MySQL 8 database scripts (schemas, migrations, seeds)
├── .gitignore    # Root Git ignore rules
└── README.md     # Project documentation
```

## Prerequisites

- **Java:** JDK 17 or higher
- **Node.js & npm:** Node.js 18+ (includes npm)
- **Database:** MySQL 8.x
- **Build Tool:** Maven Wrapper (`./mvnw` / `mvnw.cmd`) is included in `api/` (no global Maven installation required)

## Environment Setup

1. **Backend (`api/`):**
   Copy the example environment file and update it with your local MySQL credentials:
   ```bash
   cp api/.env.example api/.env
   ```

2. **Frontend (`web/`):**
   Copy the example environment file and fill in your API base URL (and Firebase config in the auth phase):
   ```bash
   cp web/.env.example web/.env
   ```

## Running the Project Independently

### Backend (`api/`)

From the `employee-directory/api` directory:

- **Windows (PowerShell / CMD):**
  ```powershell
  .\mvnw.cmd spring-boot:run
  ```
- **macOS / Linux:**
  ```bash
  ./mvnw spring-boot:run
  ```

By default, the backend runs on `http://localhost:8080` (configurable via `SERVER_PORT`).

> **Note:** Ensure your MySQL 8 server is running and the configured database exists (or configure credentials via environment variables) before starting the Spring Boot application.

### Frontend (`web/`)

From the `employee-directory/web` directory:

```bash
npm install
npm run dev
```

By default, the Vite development server runs on `http://localhost:5173`.

## Current Project Status

This repository is currently an initialized project skeleton ready for phase-by-phase implementation:
- Database schema and tables are not created yet.
- REST APIs and business logic are not implemented yet.
- React UI pages and components are not created yet.
- Firebase authentication is not implemented yet.
