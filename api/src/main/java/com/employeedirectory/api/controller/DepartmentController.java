package com.employeedirectory.api.controller;

import com.employeedirectory.api.dto.DepartmentResponse;
import com.employeedirectory.api.service.DepartmentService;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for listing company departments.
 */
@RestController
@RequestMapping("/departments")
public class DepartmentController {

    private static final Logger log = LoggerFactory.getLogger(DepartmentController.class);

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    // Return all departments sorted alphabetically for dropdowns/filters
    @GetMapping
    public ResponseEntity<List<DepartmentResponse>> getAllDepartments() {
        log.debug("GET /departments");
        return ResponseEntity.ok(departmentService.getAllDepartments());
    }
}
