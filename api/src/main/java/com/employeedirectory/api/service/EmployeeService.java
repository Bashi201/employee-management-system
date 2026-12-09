package com.employeedirectory.api.service;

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
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business operations for managing employees and recording department or job-title changes.
 */
@Service
public class EmployeeService {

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
        String normalizedName = (name == null || name.isBlank()) ? null : name.trim();
        return employeeRepository.searchEmployees(normalizedName, departmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EmployeeResponse getEmployeeById(Long employeeId) {
        Employee employee = employeeRepository.findByIdWithDepartment(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));
        return toResponse(employee);
    }

    @Transactional
    public EmployeeResponse createEmployee(EmployeeRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (employeeRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateEmailException(normalizedEmail);
        }

        Department department = findDepartmentOrThrow(request.departmentId());
        Employee employee = new Employee();
        applyRequest(employee, request, normalizedEmail, department);

        Employee saved = employeeRepository.save(employee);
        return toResponse(saved);
    }

    @Transactional
    public EmployeeResponse updateEmployee(Long employeeId, EmployeeRequest request) {
        Employee employee = employeeRepository.findByIdWithDepartment(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found with id: " + employeeId));

        String normalizedEmail = normalizeEmail(request.email());
        if (employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot(normalizedEmail, employeeId)) {
            throw new DuplicateEmailException(normalizedEmail);
        }

        Department newDepartment = findDepartmentOrThrow(request.departmentId());

        // Capture previous department and job title before mutating the entity
        String oldDepartmentName = employee.getDepartment().getDepartmentName();
        String oldJobTitle = employee.getJobTitle();

        applyRequest(employee, request, normalizedEmail, newDepartment);
        Employee updated = employeeRepository.save(employee);

        recordChangeIfNeeded(
                updated,
                oldDepartmentName,
                newDepartment.getDepartmentName(),
                oldJobTitle,
                updated.getJobTitle()
        );

        return toResponse(updated);
    }

    private Department findDepartmentOrThrow(Long departmentId) {
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found with id: " + departmentId));
    }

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
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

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
