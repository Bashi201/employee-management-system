package com.employeedirectory.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import com.employeedirectory.api.dto.DepartmentResponse;
import com.employeedirectory.api.entity.Department;
import com.employeedirectory.api.repository.DepartmentRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

    @Mock
    private DepartmentRepository departmentRepository;

    @InjectMocks
    private DepartmentService departmentService;

    @Test
    void getAllDepartmentsReturnsMappedDepartments() {
        Department eng = new Department("Engineering", "Software development");
        eng.setDepartmentId(1L);
        Department hr = new Department("Human Resources", "HR operations");
        hr.setDepartmentId(2L);
        when(departmentRepository.findAllByOrderByDepartmentNameAsc()).thenReturn(List.of(eng, hr));

        List<DepartmentResponse> result = departmentService.getAllDepartments();

        assertEquals(2, result.size());
        assertEquals(1L, result.get(0).departmentId());
        assertEquals("Engineering", result.get(0).departmentName());
        assertEquals("Software development", result.get(0).description());
        assertEquals("Human Resources", result.get(1).departmentName());
    }
}
