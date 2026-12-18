package com.employeedirectory.api.service;

import com.employeedirectory.api.dto.EmployeeChangeResponse;
import com.employeedirectory.api.dto.EmployeeRequest;
import com.employeedirectory.api.dto.EmployeeResponse;
import com.employeedirectory.api.entity.Department;
import com.employeedirectory.api.entity.Employee;
import com.employeedirectory.api.entity.EmployeeChange;
import com.employeedirectory.api.exception.DuplicateEmailException;
import com.employeedirectory.api.exception.ResourceNotFoundException;
import com.employeedirectory.api.repository.DepartmentRepository;
import com.employeedirectory.api.repository.EmployeeChangeRepository;
import com.employeedirectory.api.repository.EmployeeRepository;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business operations for managing employees and recording department or job-title changes.
 */
@Service
public class EmployeeService {

    private static final Logger log = LoggerFactory.getLogger(EmployeeService.class);

    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final EmployeeChangeRepository employeeChangeRepository;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            EmployeeChangeRepository employeeChangeRepository
    ) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.employeeChangeRepository = employeeChangeRepository;
    }

    @Transactional(readOnly = true)
    public List<EmployeeResponse> getEmployees(String name, Long departmentId) {
        // Convert blank search input to null so the query skips the name filter
        String normalizedName = (name == null || name.isBlank()) ? null : name.trim();
        try {
            List<EmployeeResponse> results = employeeRepository.searchEmployees(normalizedName, departmentId)
                    .stream()
                    .map(this::toResponse)
                    .toList();
            log.debug("Fetched {} employees (nameFilter={}, departmentId={})",
                    results.size(), normalizedName != null, departmentId);
            return results;
        } catch (DataAccessException ex) {
            log.error("Failed to fetch employees (nameFilter={}, departmentId={})", normalizedName != null, departmentId);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(Long employeeId) {
        try {
            // Fetch with department joined since open-in-view is disabled
            Employee employee = employeeRepository.findByIdWithDepartment(employeeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));
            log.debug("Fetched employee id={}", employeeId);
            return toResponse(employee);
        } catch (DataAccessException ex) {
            log.error("Failed to fetch employee id={}", employeeId);
            throw ex;
        }
    }

    @Transactional
    public EmployeeResponse createEmployee(EmployeeRequest request) {
        // Normalize email first and reject duplicates case-insensitively
        String normalizedEmail = normalizeEmail(request.email());
        if (employeeRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateEmailException(normalizedEmail);
        }

        // Verify the department exists before saving the new employee
        Department department = findDepartmentOrThrow(request.departmentId());
        Employee employee = new Employee();
        applyRequest(employee, request, normalizedEmail, department);

        try {
            Employee saved = employeeRepository.save(employee);
            log.info("Created employee id={} in departmentId={}", saved.getEmployeeId(), department.getDepartmentId());
            return toResponse(saved);
        } catch (DataAccessException ex) {
            // Rethrow so the transaction rolls back and GlobalExceptionHandler builds the response
            log.error("Failed to create employee in departmentId={}", department.getDepartmentId());
            throw ex;
        }
    }

    @Transactional
    public EmployeeResponse updateEmployee(Long employeeId, EmployeeRequest request) {
        Employee employee = employeeRepository.findByIdWithDepartment(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));

        // Reject duplicate email only if it belongs to a different employee
        String normalizedEmail = normalizeEmail(request.email());
        if (employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot(normalizedEmail, employeeId)) {
            throw new DuplicateEmailException(normalizedEmail);
        }

        Department newDepartment = findDepartmentOrThrow(request.departmentId());

        // Capture previous department and job title before mutating the entity
        String oldDepartmentName = employee.getDepartment().getDepartmentName();
        String oldJobTitle = employee.getJobTitle();

        applyRequest(employee, request, normalizedEmail, newDepartment);
        try {
            Employee updated = employeeRepository.save(employee);

            // Log an audit row if department or job title changed
            recordChangeIfNeeded(
                    updated,
                    oldDepartmentName,
                    newDepartment.getDepartmentName(),
                    oldJobTitle,
                    updated.getJobTitle()
            );

            log.info("Updated employee id={}", updated.getEmployeeId());
            return toResponse(updated);
        } catch (DataAccessException ex) {
            // Rethrow so the employee update and audit row roll back together
            log.error("Failed to update employee id={}", employeeId);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public List<EmployeeChangeResponse> getEmployeeChanges(Long employeeId) {
        // 404 for unknown employees rather than an empty history
        if (!employeeRepository.existsById(employeeId)) {
            throw new ResourceNotFoundException("Employee not found with id: " + employeeId);
        }
        return employeeChangeRepository.findByEmployeeEmployeeIdOrderByChangedAtDescChangeIdDesc(employeeId)
                .stream()
                .map(change -> new EmployeeChangeResponse(
                        change.getChangeId(),
                        change.getOldDepartment(),
                        change.getNewDepartment(),
                        change.getOldJobTitle(),
                        change.getNewJobTitle(),
                        change.getChangedAt().atZone(ZoneId.systemDefault()).toOffsetDateTime()))
                .toList();
    }

    @Transactional
    public void deleteEmployee(Long employeeId) {
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));
        // Delete audit history first so the foreign key never blocks the employee delete
        employeeChangeRepository.deleteByEmployeeEmployeeId(employeeId);
        employeeRepository.delete(employee);
        log.info("Deleted employee id={}", employeeId);
    }

    // Shared helper so missing departments always return a 404
    private Department findDepartmentOrThrow(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));
    }

    // Copy validated request fields onto the entity and trim whitespace
    private void applyRequest(
            Employee employee,
            EmployeeRequest request,
            String normalizedEmail,
            Department department
    ) {
        employee.setName(request.name().trim());
        employee.setEmail(normalizedEmail);
        employee.setJobTitle(request.jobTitle().trim());
        employee.setDepartment(department);
        employee.setHireDate(request.hireDate());
        employee.setStatus(request.status());
    }

    /**
     * Records an audit entry only when the employee's department or job title actually changed.
     */
    private void recordChangeIfNeeded(
            Employee employee,
            String oldDepartment,
            String newDepartment,
            String oldJobTitle,
            String newJobTitle
    ) {
        // Skip audit row if neither department nor job title changed
        boolean departmentChanged = !Objects.equals(oldDepartment, newDepartment);
        boolean jobTitleChanged = !Objects.equals(oldJobTitle, newJobTitle);
        if (!departmentChanged && !jobTitleChanged) {
            return;
        }

        EmployeeChange change = new EmployeeChange();
        change.setEmployee(employee);
        change.setOldDepartment(oldDepartment);
        change.setNewDepartment(newDepartment);
        change.setOldJobTitle(oldJobTitle);
        change.setNewJobTitle(newJobTitle);
        change.setChangedAt(LocalDateTime.now());
        employeeChangeRepository.save(change);
        log.info("Recorded employee change audit for employeeId={} (departmentChanged={}, jobTitleChanged={})",
                employee.getEmployeeId(), departmentChanged, jobTitleChanged);
    }

    // Trim and lowercase email so uniqueness checks stay consistent
    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    // Flatten Employee + Department fields into the API response DTO
    private EmployeeResponse toResponse(Employee employee) {
        Department department = employee.getDepartment();
        return new EmployeeResponse(
                employee.getEmployeeId(),
                employee.getName(),
                employee.getEmail(),
                employee.getJobTitle(),
                department.getDepartmentId(),
                department.getDepartmentName(),
                employee.getHireDate(),
                employee.getStatus()
        );
    }
}
