package com.employeedirectory.api.dto;

/**
 * Response payload representing a company department.
 */
public record DepartmentResponse(
        Long departmentId,
        String departmentName,
        String description
) {
}
