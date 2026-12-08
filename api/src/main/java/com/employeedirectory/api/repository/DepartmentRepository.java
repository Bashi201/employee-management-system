package com.employeedirectory.api.repository;

import com.employeedirectory.api.entity.Department;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Data access methods for {@link Department} records.
 */
public interface DepartmentRepository extends JpaRepository<Department, Long> {

    List<Department> findAllByOrderByDepartmentNameAsc();
}
