-- Employee Directory Management System — Seed Data
-- Run schema.sql before running this script.

USE employee_directory;

-- Sample Departments
INSERT INTO department (department_name, description) VALUES
    ('Engineering', 'Software development, architecture, and platform reliability'),
    ('Human Resources', 'Talent acquisition, employee relations, and HR operations'),
    ('Finance', 'Accounting, payroll, budgeting, and financial planning'),
    ('Marketing', 'Brand strategy, digital campaigns, and communications'),
    ('Operations', 'Facilities, logistics, and internal business operations');

-- Sample Employees
INSERT INTO employee (name, email, job_title, department_id, hire_date, status) VALUES
    ('Alice Perera', 'alice.perera@company.com', 'Senior Software Engineer', 1, '2022-03-14', 'ACTIVE'),
    ('Kasun Silva', 'kasun.silva@company.com', 'DevOps Engineer', 1, '2023-07-01', 'ACTIVE'),
    ('Nimali Fernando', 'nimali.fernando@company.com', 'HR Manager', 2, '2021-01-18', 'ACTIVE'),
    ('Dineth Jayawardena', 'dineth.jayawardena@company.com', 'Talent Acquisition Specialist', 2, '2024-02-10', 'ACTIVE'),
    ('Ruwan Bandara', 'ruwan.bandara@company.com', 'Financial Analyst', 3, '2022-09-05', 'ACTIVE'),
    ('Tharushi Wijesinghe', 'tharushi.wijesinghe@company.com', 'Digital Marketing Lead', 4, '2023-04-22', 'ACTIVE'),
    ('Malith Gunasekara', 'malith.gunasekara@company.com', 'Operations Coordinator', 5, '2021-11-30', 'INACTIVE'),
    ('Sahan Wickramasinghe', 'sahan.wickramasinghe@company.com', 'QA Engineer', 1, '2024-06-15', 'ACTIVE');

-- Sample Employee Change History
INSERT INTO employee_change (employee_id, old_department, new_department, old_job_title, new_job_title, changed_at) VALUES
    (1, 'Engineering', 'Engineering', 'Software Engineer', 'Senior Software Engineer', '2024-04-01 09:30:00'),
    (6, 'Operations', 'Marketing', 'Marketing Coordinator', 'Digital Marketing Lead', '2024-08-15 14:00:00');
