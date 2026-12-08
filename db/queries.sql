-- Employee Directory Management System — Reference Queries
-- Useful queries matching the application's features and verification checks.

USE employee_directory;

-- 1. List all departments
SELECT department_id, department_name, description
FROM department
ORDER BY department_name ASC;

-- 2. List all employees with their department name (GET /employees)
SELECT e.employee_id,
       e.name,
       e.email,
       e.job_title,
       d.department_id,
       d.department_name,
       e.hire_date,
       e.status
FROM employee e
JOIN department d ON e.department_id = d.department_id
ORDER BY e.name ASC;

-- 3. Search employees by name (GET /employees?name=alice)
SELECT e.employee_id,
       e.name,
       e.email,
       e.job_title,
       d.department_name,
       e.hire_date,
       e.status
FROM employee e
JOIN department d ON e.department_id = d.department_id
WHERE LOWER(e.name) LIKE LOWER('%alice%')
ORDER BY e.name ASC;

-- 4. Filter employees by department (GET /employees?departmentId=1)
SELECT e.employee_id,
       e.name,
       e.email,
       e.job_title,
       d.department_name,
       e.hire_date,
       e.status
FROM employee e
JOIN department d ON e.department_id = d.department_id
WHERE e.department_id = 1
ORDER BY e.name ASC;

-- 5. Combined name search and department filter (GET /employees?name=silva&departmentId=1)
SELECT e.employee_id,
       e.name,
       e.email,
       e.job_title,
       d.department_name,
       e.hire_date,
       e.status
FROM employee e
JOIN department d ON e.department_id = d.department_id
WHERE e.department_id = 1
  AND LOWER(e.name) LIKE LOWER('%silva%')
ORDER BY e.name ASC;

-- 6. View individual employee details (GET /employees/{id})
SELECT e.employee_id,
       e.name,
       e.email,
       e.job_title,
       d.department_id,
       d.department_name,
       e.hire_date,
       e.status
FROM employee e
JOIN department d ON e.department_id = d.department_id
WHERE e.employee_id = 1;

-- 7. View department and job-title change history for an employee
SELECT c.change_id,
       e.name AS employee_name,
       c.old_department,
       c.new_department,
       c.old_job_title,
       c.new_job_title,
       c.changed_at
FROM employee_change c
JOIN employee e ON c.employee_id = e.employee_id
WHERE c.employee_id = 1
ORDER BY c.changed_at DESC;

-- 8. Dashboard summary counts (total, active, inactive)
SELECT COUNT(*) AS total_employees,
       SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_employees,
       SUM(CASE WHEN status = 'INACTIVE' THEN 1 ELSE 0 END) AS inactive_employees
FROM employee;
