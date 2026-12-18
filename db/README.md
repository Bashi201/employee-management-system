# Database Scripts (`db/`)

This folder contains the MySQL 8 database design and SQL scripts for the **Employee Directory Management System**.

## Files

- [er-diagram.md](er-diagram.md) — Entity-Relationship diagram, foreign key rules, and index justifications.
- [schema.sql](schema.sql) — Creates the `department`, `employee`, and `employee_change` tables, constraints, and indexes.
- [seed.sql](seed.sql) — Inserts sample departments, employees, and sample change-history records for local development.
- [seed-more.sql](seed-more.sql) — Optional: 24 more employees and extra change history (useful for pagination, sorting and the History timeline). Safe to re-run.
- [queries.sql](queries.sql) — Reference SQL queries for listing, searching, filtering, employee details, and change history.

## How to Run the Scripts

Run them in order:

1. Execute **`schema.sql`** first to create the database and tables.
2. Execute **`seed.sql`** next to populate sample records.
3. Optionally run **`queries.sql`** to verify search, filter, and audit history queries.

### Option A: phpMyAdmin / MySQL Workbench
1. Open phpMyAdmin (`http://localhost/phpmyadmin/`) or MySQL Workbench.
2. Import or paste the contents of `schema.sql` and run it.
3. Import or paste the contents of `seed.sql` and run it.

### Option B: MySQL CLI
```bash
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
mysql -u root -p < db/seed-more.sql   # optional extra demo data
```
