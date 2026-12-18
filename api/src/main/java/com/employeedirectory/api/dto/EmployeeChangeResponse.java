package com.employeedirectory.api.dto;

import java.time.OffsetDateTime;

/**
 * One audit entry from an employee's department and job-title change history.
 */
public record EmployeeChangeResponse(
        Long changeId,
        String oldDepartment,
        String newDepartment,
        String oldJobTitle,
        String newJobTitle,
        // Includes the server's UTC offset so each browser can show it in local time
        OffsetDateTime changedAt
) {
}
