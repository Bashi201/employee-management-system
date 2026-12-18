package com.employeedirectory.api.dto;

import java.time.LocalDateTime;

/**
 * One audit entry from an employee's department and job-title change history.
 */
public record EmployeeChangeResponse(
        Long changeId,
        String oldDepartment,
        String newDepartment,
        String oldJobTitle,
        String newJobTitle,
        LocalDateTime changedAt
) {
}
