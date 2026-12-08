-- Employee Directory Management System — Database Schema
-- Target: MySQL 8+ (compatible with MariaDB 10.4+)

CREATE DATABASE IF NOT EXISTS employee_directory
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE employee_directory;

-- Drop child tables first so this script can be re-run cleanly in development
DROP TABLE IF EXISTS employee_change;
DROP TABLE IF EXISTS employee;
DROP TABLE IF EXISTS department;

-- 1. Department table
CREATE TABLE department (
    department_id   BIGINT       NOT NULL AUTO_INCREMENT,
    department_name VARCHAR(100) NOT NULL,
    description     VARCHAR(255) NULL,
    CONSTRAINT pk_department PRIMARY KEY (department_id),
    CONSTRAINT uq_department_name UNIQUE (department_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Employee table
CREATE TABLE employee (
    employee_id   BIGINT       NOT NULL AUTO_INCREMENT,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL,
    job_title     VARCHAR(100) NOT NULL,
    department_id BIGINT       NOT NULL,
    hire_date     DATE         NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT pk_employee PRIMARY KEY (employee_id),
    CONSTRAINT uq_employee_email UNIQUE (email),
    CONSTRAINT chk_employee_status CHECK (status IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT fk_employee_department
        FOREIGN KEY (department_id)
        REFERENCES department (department_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes justified by application search and filter queries
CREATE INDEX idx_employee_name ON employee (name);
CREATE INDEX idx_employee_department ON employee (department_id);
CREATE INDEX idx_employee_dept_name ON employee (department_id, name);

-- 3. Employee_Change audit history table
CREATE TABLE employee_change (
    change_id      BIGINT       NOT NULL AUTO_INCREMENT,
    employee_id    BIGINT       NOT NULL,
    old_department VARCHAR(100) NULL,
    new_department VARCHAR(100) NULL,
    old_job_title  VARCHAR(100) NULL,
    new_job_title  VARCHAR(100) NULL,
    changed_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_employee_change PRIMARY KEY (change_id),
    CONSTRAINT fk_change_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee (employee_id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Index for retrieving an employee's change timeline in chronological order
CREATE INDEX idx_change_employee_changed_at ON employee_change (employee_id, changed_at);
