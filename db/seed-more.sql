-- Employee Directory Management System — Additional Demo Data
-- Optional: run after seed.sql to fill the directory (pagination, sorting, history timeline).
-- Safe to re-run: existing emails and history rows are skipped.

USE employee_directory;

-- 24 more employees across all five departments (departments looked up by name)
INSERT IGNORE INTO employee (name, email, job_title, department_id, hire_date, status)
SELECT e.name, e.email, e.job_title, d.department_id, e.hire_date, e.status
FROM (
    SELECT 'Chamari Rathnayake' AS name, 'chamari.rathnayake@company.com' AS email, 'Frontend Engineer' AS job_title, 'Engineering' AS dept, DATE '2025-01-06' AS hire_date, 'ACTIVE' AS status
    UNION ALL SELECT 'Pasindu Herath', 'pasindu.herath@company.com', 'Backend Engineer', 'Engineering', '2024-09-02', 'ACTIVE'
    UNION ALL SELECT 'Ishara Dissanayake', 'ishara.dissanayake@company.com', 'Engineering Manager', 'Engineering', '2020-05-11', 'ACTIVE'
    UNION ALL SELECT 'Yasith Karunaratne', 'yasith.karunaratne@company.com', 'Mobile Developer', 'Engineering', '2025-06-16', 'ACTIVE'
    UNION ALL SELECT 'Hiruni Senanayake', 'hiruni.senanayake@company.com', 'Data Engineer', 'Engineering', '2023-11-20', 'ACTIVE'
    UNION ALL SELECT 'Lahiru Abeysekara', 'lahiru.abeysekara@company.com', 'Site Reliability Engineer', 'Engineering', '2022-02-28', 'INACTIVE'
    UNION ALL SELECT 'Nadeesha Kumari', 'nadeesha.kumari@company.com', 'Software Engineer Intern', 'Engineering', '2026-10-01', 'ACTIVE'
    UNION ALL SELECT 'Sachini Peiris', 'sachini.peiris@company.com', 'HR Business Partner', 'Human Resources', '2022-06-13', 'ACTIVE'
    UNION ALL SELECT 'Dulanjali Mendis', 'dulanjali.mendis@company.com', 'Learning & Development Officer', 'Human Resources', '2025-03-03', 'ACTIVE'
    UNION ALL SELECT 'Kavindu Ekanayake', 'kavindu.ekanayake@company.com', 'Payroll Administrator', 'Human Resources', '2019-08-19', 'INACTIVE'
    UNION ALL SELECT 'Shehan de Silva', 'shehan.desilva@company.com', 'Finance Manager', 'Finance', '2018-04-02', 'ACTIVE'
    UNION ALL SELECT 'Anjali Ranasinghe', 'anjali.ranasinghe@company.com', 'Accountant', 'Finance', '2024-01-15', 'ACTIVE'
    UNION ALL SELECT 'Tharindu Weerasinghe', 'tharindu.weerasinghe@company.com', 'Budget Analyst', 'Finance', '2025-08-25', 'ACTIVE'
    UNION ALL SELECT 'Gayani Amarasinghe', 'gayani.amarasinghe@company.com', 'Accounts Payable Clerk', 'Finance', '2021-07-07', 'INACTIVE'
    UNION ALL SELECT 'Ravindu Jayasuriya', 'ravindu.jayasuriya@company.com', 'Content Strategist', 'Marketing', '2023-02-06', 'ACTIVE'
    UNION ALL SELECT 'Methmi Gunawardena', 'methmi.gunawardena@company.com', 'Social Media Specialist', 'Marketing', '2025-10-13', 'ACTIVE'
    UNION ALL SELECT 'Sandun Liyanage', 'sandun.liyanage@company.com', 'Brand Manager', 'Marketing', '2020-11-23', 'ACTIVE'
    UNION ALL SELECT 'Oshadi Samarawickrama', 'oshadi.samarawickrama@company.com', 'Graphic Designer', 'Marketing', '2024-05-20', 'INACTIVE'
    UNION ALL SELECT 'Isuru Pathirana', 'isuru.pathirana@company.com', 'Operations Manager', 'Operations', '2019-03-18', 'ACTIVE'
    UNION ALL SELECT 'Nethmi Wanigasekara', 'nethmi.wanigasekara@company.com', 'Logistics Coordinator', 'Operations', '2024-11-04', 'ACTIVE'
    UNION ALL SELECT 'Chathura Madushanka', 'chathura.madushanka@company.com', 'Facilities Supervisor', 'Operations', '2022-12-12', 'ACTIVE'
    UNION ALL SELECT 'Piumi Hettiarachchi', 'piumi.hettiarachchi@company.com', 'Procurement Officer', 'Operations', '2026-02-09', 'ACTIVE'
    UNION ALL SELECT 'Dilshan Rajapaksha', 'dilshan.rajapaksha@company.com', 'IT Support Technician', 'Operations', '2023-08-28', 'INACTIVE'
    UNION ALL SELECT 'Kaveesha Navaratne', 'kaveesha.navaratne@company.com', 'Product Designer', 'Engineering', '2026-07-20', 'ACTIVE'
) AS e
JOIN department d ON d.department_name = e.dept;

-- Promotions and transfers so the profile History timeline has entries
INSERT INTO employee_change (employee_id, old_department, new_department, old_job_title, new_job_title, changed_at)
SELECT emp.employee_id, c.old_department, c.new_department, c.old_job_title, c.new_job_title, c.changed_at
FROM (
    SELECT 'ishara.dissanayake@company.com' AS email, 'Engineering' AS old_department, 'Engineering' AS new_department, 'Software Engineer' AS old_job_title, 'Senior Software Engineer' AS new_job_title, TIMESTAMP '2022-01-10 10:00:00' AS changed_at
    UNION ALL SELECT 'ishara.dissanayake@company.com', 'Engineering', 'Engineering', 'Senior Software Engineer', 'Engineering Manager', '2024-07-01 09:00:00'
    UNION ALL SELECT 'shehan.desilva@company.com', 'Finance', 'Finance', 'Senior Accountant', 'Finance Manager', '2021-04-05 11:15:00'
    UNION ALL SELECT 'hiruni.senanayake@company.com', 'Finance', 'Engineering', 'Data Analyst', 'Data Engineer', '2025-02-17 14:30:00'
    UNION ALL SELECT 'isuru.pathirana@company.com', 'Operations', 'Operations', 'Operations Coordinator', 'Operations Manager', '2023-09-11 08:45:00'
    UNION ALL SELECT 'ravindu.jayasuriya@company.com', 'Human Resources', 'Marketing', 'Internal Communications Officer', 'Content Strategist', '2024-03-04 13:00:00'
) AS c
JOIN employee emp ON emp.email = c.email
WHERE NOT EXISTS (
    SELECT 1 FROM employee_change ec
    WHERE ec.employee_id = emp.employee_id AND ec.changed_at = c.changed_at
);
