package com.employeedirectory.api.repository;

import com.employeedirectory.api.entity.Employee;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Data access methods for {@link Employee} records.
 */
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    /**
     * Fetches a single employee along with its department in one query
     * so callers work cleanly with {@code spring.jpa.open-in-view=false}.
     */
    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.department
            WHERE e.employeeId = :id
            """)
    Optional<Employee> findByIdWithDepartment(@Param("id") Long id);

    /**
     * Lists employees with optional case-insensitive name search and optional
     * department filter. Passing {@code null} for either parameter skips that filter.
     */
    @Query("""
            SELECT e
            FROM Employee e
            JOIN FETCH e.department d
            WHERE (:name IS NULL OR LOWER(e.name) LIKE LOWER(CONCAT('%', :name, '%')))
              AND (:departmentId IS NULL OR d.departmentId = :departmentId)
            ORDER BY e.name ASC
            """)
    List<Employee> searchEmployees(
            @Param("name") String name,
            @Param("departmentId") Long departmentId
    );

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndEmployeeIdNot(String email, Long employeeId);
}
