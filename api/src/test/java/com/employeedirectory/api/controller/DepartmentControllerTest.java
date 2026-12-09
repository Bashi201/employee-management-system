package com.employeedirectory.api.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.employeedirectory.api.config.CorsConfig;
import com.employeedirectory.api.dto.DepartmentResponse;
import com.employeedirectory.api.exception.GlobalExceptionHandler;
import com.employeedirectory.api.service.DepartmentService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DepartmentController.class)
@Import({GlobalExceptionHandler.class, CorsConfig.class})
class DepartmentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DepartmentService departmentService;

    @Test
    void getAllDepartmentsReturnsSortedListWithCorsHeader() throws Exception {
        when(departmentService.getAllDepartments()).thenReturn(List.of(
                new DepartmentResponse(1L, "Engineering", "Software development"),
                new DepartmentResponse(2L, "Human Resources", "HR operations")
        ));

        mockMvc.perform(get("/departments")
                        .header("Origin", "http://localhost:5173"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(jsonPath("$[0].departmentId").value(1))
                .andExpect(jsonPath("$[0].departmentName").value("Engineering"))
                .andExpect(jsonPath("$[1].departmentName").value("Human Resources"));
    }
}
