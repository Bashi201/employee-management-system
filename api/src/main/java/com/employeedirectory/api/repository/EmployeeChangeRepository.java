package com.employeedirectory.api.repository;

import com.employeedirectory.api.entity.EmployeeChange;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Data access methods for {@link EmployeeChange} audit history records.
 */
public interface EmployeeChangeRepository extends JpaRepository<EmployeeChange, Long> {

    List<EmployeeChange> findByEmployeeEmployeeIdOrderByChangedAtDescChangeIdDesc(Long employeeId);

    // Remove an employee's audit rows before the employee itself (FK has no JPA-level cascade)
    void deleteByEmployeeEmployeeId(Long employeeId);
}
