package com.employeedirectory.api.controller;

import com.employeedirectory.api.dto.EmployeeChangeResponse;
import com.employeedirectory.api.dto.EmployeeRequest;
import com.employeedirectory.api.dto.EmployeeResponse;
import com.employeedirectory.api.service.EmployeeService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * REST endpoints for querying, creating, and updating employee directory records.
 */
@RestController
@RequestMapping("/employees")
public class EmployeeController {

    private static final Logger log = LoggerFactory.getLogger(EmployeeController.class);

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    // List employees with optional name search and department filter
    @GetMapping
    public ResponseEntity<List<EmployeeResponse>> getEmployees(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Long departmentId
    ) {
        log.debug("GET /employees (nameFilter={}, departmentId={})", name != null, departmentId);
        return ResponseEntity.ok(employeeService.getEmployees(name, departmentId));
    }

    // Fetch a single employee profile by ID
    @GetMapping("/{id}")
    public ResponseEntity<EmployeeResponse> getEmployeeById(@PathVariable Long id) {
        log.debug("GET /employees/{}", id);
        return ResponseEntity.ok(employeeService.getEmployeeById(id));
    }

    // Department and job-title change history for one employee, newest first
    @GetMapping("/{id}/changes")
    public ResponseEntity<List<EmployeeChangeResponse>> getEmployeeChanges(@PathVariable Long id) {
        log.debug("GET /employees/{}/changes", id);
        return ResponseEntity.ok(employeeService.getEmployeeChanges(id));
    }

    // Validate input, create employee, and return 201 Created with Location header
    @PostMapping
    public ResponseEntity<EmployeeResponse> createEmployee(@Valid @RequestBody EmployeeRequest request) {
        log.info("POST /employees (departmentId={})", request.departmentId());
        EmployeeResponse created = employeeService.createEmployee(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.employeeId())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    // Validate input and update an existing employee record
    @PutMapping("/{id}")
    public ResponseEntity<EmployeeResponse> updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody EmployeeRequest request
    ) {
        log.info("PUT /employees/{}", id);
        return ResponseEntity.ok(employeeService.updateEmployee(id, request));
    }

    // Permanently delete an employee and their change history; 204 on success
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEmployee(@PathVariable Long id) {
        log.info("DELETE /employees/{}", id);
        employeeService.deleteEmployee(id);
        return ResponseEntity.noContent().build();
    }
}
