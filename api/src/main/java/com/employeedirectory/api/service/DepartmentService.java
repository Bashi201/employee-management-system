package com.employeedirectory.api.service;

import com.employeedirectory.api.dto.DepartmentResponse;
import com.employeedirectory.api.entity.Department;
import com.employeedirectory.api.repository.DepartmentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business operations for reading company departments.
 */
@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    // Read-only lookup: fetch sorted departments and convert to DTOs
    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAllByOrderByDepartmentNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // Map Department JPA entity to API response record
    private DepartmentResponse toResponse(Department department) {
        return new DepartmentResponse(
                department.getDepartmentId(),
                department.getDepartmentName(),
                department.getDescription()
        );
    }
}
