package com.employeedirectory.api.dto;

import com.employeedirectory.api.entity.EmployeeStatus;
import java.time.LocalDate;

/**
 * Response payload representing an employee and their assigned department.
 */
public record EmployeeResponse(
        Long employeeId,
        String name,
        String email,
        String jobTitle,
        Long departmentId,
        String departmentName,
        LocalDate hireDate,
        EmployeeStatus status
) {
}
