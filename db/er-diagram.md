# Employee Directory — Entity-Relationship (ER) Diagram

## ER Diagram

```mermaid
erDiagram
    department ||--o{ employee : "employs"
    employee ||--o{ employee_change : "tracks history"

    department {
        BIGINT department_id PK "Auto-increment primary key"
        VARCHAR(100) department_name UK "NOT NULL, Unique"
        VARCHAR(255) description "Optional description"
    }

    employee {
        BIGINT employee_id PK "Auto-increment primary key"
        VARCHAR(120) name "NOT NULL, Indexed"
        VARCHAR(150) email UK "NOT NULL, Unique"
        VARCHAR(100) job_title "NOT NULL"
        BIGINT department_id FK "NOT NULL, -> department"
        DATE hire_date "NOT NULL"
        VARCHAR(20) status "NOT NULL (ACTIVE | INACTIVE)"
    }

    employee_change {
        BIGINT change_id PK "Auto-increment primary key"
        BIGINT employee_id FK "NOT NULL, -> employee"
        VARCHAR(100) old_department "Previous department name"
        VARCHAR(100) new_department "Updated department name"
        VARCHAR(100) old_job_title "Previous job title"
        VARCHAR(100) new_job_title "Updated job title"
        DATETIME changed_at "NOT NULL, Default CURRENT_TIMESTAMP"
    }
```

## Relationships & Integrity Rules

1. **Department → Employee (`1 : N`)**
   - Every employee belongs to one department (`employee.department_id` references `department.department_id`).
   - `ON UPDATE CASCADE ON DELETE RESTRICT` prevents deleting a department while employees are still assigned to it.

2. **Employee → Employee_Change (`1 : N`)**
   - Each employee can have zero or more change-history records (`employee_change.employee_id` references `employee.employee_id`).
   - Department and job-title values are stored as text snapshots (`old_department`, `new_department`, `old_job_title`, `new_job_title`) so historical audit logs stay accurate even if a department name is updated later.

## Query-Justified Indexes

| Table | Index Name | Columns | Purpose |
| --- | --- | --- | --- |
| `employee` | `idx_employee_name` | `(name)` | Speeds up name-based search queries (`GET /employees?name=...`) |
| `employee` | `idx_employee_department` | `(department_id)` | Speeds up department filtering (`GET /employees?departmentId=...`) and joins |
| `employee` | `idx_employee_dept_name` | `(department_id, name)` | Speeds up combined department filter + name search |
| `employee_change` | `idx_change_employee_changed_at` | `(employee_id, changed_at)` | Speeds up loading an employee's change history ordered by most recent |
