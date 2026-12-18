package com.employeedirectory.api.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.employeedirectory.api.config.CorsConfig;
import com.employeedirectory.api.dto.EmployeeChangeResponse;
import com.employeedirectory.api.dto.EmployeeResponse;
import com.employeedirectory.api.entity.EmployeeStatus;
import com.employeedirectory.api.exception.DuplicateEmailException;
import com.employeedirectory.api.exception.GlobalExceptionHandler;
import com.employeedirectory.api.exception.ResourceNotFoundException;
import com.employeedirectory.api.security.FirebaseTokenVerifier;
import com.employeedirectory.api.security.InvalidFirebaseTokenException;
import com.employeedirectory.api.security.VerifiedFirebaseUser;
import com.employeedirectory.api.service.EmployeeService;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(EmployeeController.class)
@Import({GlobalExceptionHandler.class, CorsConfig.class})
class EmployeeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EmployeeService employeeService;

    @MockitoBean
    private FirebaseTokenVerifier firebaseTokenVerifier;

    @BeforeEach
    void setUpAuth() {
        when(firebaseTokenVerifier.verify("valid-token"))
                .thenReturn(new VerifiedFirebaseUser("uid-123", "hr@company.com"));
        when(firebaseTokenVerifier.verify("expired-token"))
                .thenThrow(new InvalidFirebaseTokenException("Invalid or expired Firebase ID token."));
    }

    private static EmployeeResponse sampleEmployee() {
        return new EmployeeResponse(
                1L,
                "Alice Perera",
                "alice.perera@company.com",
                "Senior Software Engineer",
                1L,
                "Engineering",
                LocalDate.of(2022, 3, 14),
                EmployeeStatus.ACTIVE
        );
    }

    @Test
    void getEmployeesReturns401WhenTokenMissingOrInvalid() throws Exception {
        mockMvc.perform(get("/employees")
                        .header("Origin", "http://localhost:5173"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"));

        mockMvc.perform(get("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid or expired Firebase ID token."));
    }

    @Test
    void getEmployeesReturnsListAndForwardsOptionalParams() throws Exception {
        when(employeeService.getEmployees("alice", 1L)).thenReturn(List.of(sampleEmployee()));

        mockMvc.perform(get("/employees")
                        .param("name", "alice")
                        .param("departmentId", "1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .header("Origin", "http://localhost:5173"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(jsonPath("$[0].employeeId").value(1))
                .andExpect(jsonPath("$[0].name").value("Alice Perera"))
                .andExpect(jsonPath("$[0].departmentName").value("Engineering"));

        verify(employeeService).getEmployees("alice", 1L);
    }

    @Test
    void getEmployeeByIdReturnsEmployee() throws Exception {
        when(employeeService.getEmployeeById(1L)).thenReturn(sampleEmployee());

        mockMvc.perform(get("/employees/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("alice.perera@company.com"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void getEmployeeByIdReturns404WhenMissing() throws Exception {
        when(employeeService.getEmployeeById(999L))
                .thenThrow(new ResourceNotFoundException("Employee not found with id: 999"));

        mockMvc.perform(get("/employees/999")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Employee not found with id: 999"));
    }

    @Test
    void createEmployeeReturns201WithLocationHeader() throws Exception {
        EmployeeResponse created = new EmployeeResponse(
                9L,
                "Nuwan Perera",
                "nuwan.perera@company.com",
                "Software Engineer",
                1L,
                "Engineering",
                LocalDate.of(2025, 1, 15),
                EmployeeStatus.ACTIVE
        );
        when(employeeService.createEmployee(any())).thenReturn(created);

        String payload = """
                {
                  "name": "Nuwan Perera",
                  "email": "nuwan.perera@company.com",
                  "jobTitle": "Software Engineer",
                  "departmentId": 1,
                  "hireDate": "2025-01-15",
                  "status": "ACTIVE"
                }
                """;

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/employees/9"))
                .andExpect(jsonPath("$.employeeId").value(9))
                .andExpect(jsonPath("$.email").value("nuwan.perera@company.com"));
    }

    @Test
    void createEmployeeReturns400OnValidationFailure() throws Exception {
        String invalidPayload = """
                {
                  "name": "",
                  "email": "not-an-email",
                  "jobTitle": "",
                  "departmentId": null,
                  "hireDate": null,
                  "status": null
                }
                """;

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }

    @Test
    void createEmployeeReturns409OnDuplicateEmail() throws Exception {
        when(employeeService.createEmployee(any()))
                .thenThrow(new DuplicateEmailException("alice.perera@company.com"));

        String payload = """
                {
                  "name": "Alice Clone",
                  "email": "alice.perera@company.com",
                  "jobTitle": "Engineer",
                  "departmentId": 1,
                  "hireDate": "2025-01-15",
                  "status": "ACTIVE"
                }
                """;

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void updateEmployeeReturns200() throws Exception {
        EmployeeResponse updated = new EmployeeResponse(
                1L,
                "Alice Perera",
                "alice.perera@company.com",
                "Staff Software Engineer",
                2L,
                "Human Resources",
                LocalDate.of(2022, 3, 14),
                EmployeeStatus.ACTIVE
        );
        when(employeeService.updateEmployee(eq(1L), any())).thenReturn(updated);

        String payload = """
                {
                  "name": "Alice Perera",
                  "email": "alice.perera@company.com",
                  "jobTitle": "Staff Software Engineer",
                  "departmentId": 2,
                  "hireDate": "2022-03-14",
                  "status": "ACTIVE"
                }
                """;

        mockMvc.perform(put("/employees/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Staff Software Engineer"))
                .andExpect(jsonPath("$.departmentName").value("Human Resources"));
    }

    @Test
    void getEmployeeChangesReturnsHistory() throws Exception {
        when(employeeService.getEmployeeChanges(1L)).thenReturn(List.of(new EmployeeChangeResponse(
                5L, "Engineering", "Finance", "Engineer", "Analyst", OffsetDateTime.of(2025, 6, 1, 9, 30, 0, 0, ZoneOffset.UTC))));

        mockMvc.perform(get("/employees/1/changes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].changeId").value(5))
                .andExpect(jsonPath("$[0].newDepartment").value("Finance"))
                .andExpect(jsonPath("$[0].changedAt").value("2025-06-01T09:30:00Z"));
    }

    @Test
    void getEmployeeChangesReturns404WhenEmployeeMissing() throws Exception {
        when(employeeService.getEmployeeChanges(999L))
                .thenThrow(new ResourceNotFoundException("Employee not found with id: 999"));

        mockMvc.perform(get("/employees/999/changes")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isNotFound());
    }

    @Test
    void createEmployeeReturns400WhenHireDateInFuture() throws Exception {
        String payload = """
                {
                  "name": "Future Hire",
                  "email": "future@company.com",
                  "jobTitle": "Engineer",
                  "departmentId": 1,
                  "hireDate": "%s",
                  "status": "ACTIVE"
                }
                """.formatted(LocalDate.now().plusDays(30));

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.hireDate").value("Hire date cannot be in the future"));
    }

    @Test
    void deleteEmployeeReturns204() throws Exception {
        mockMvc.perform(delete("/employees/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isNoContent());

        verify(employeeService).deleteEmployee(1L);
    }

    @Test
    void deleteEmployeeReturns404WhenMissing() throws Exception {
        doThrow(new ResourceNotFoundException("Employee not found with id: 999"))
                .when(employeeService).deleteEmployee(999L);

        mockMvc.perform(delete("/employees/999")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void corsPreflightAllowsViteOriginWithoutAuthentication() throws Exception {
        mockMvc.perform(options("/employees")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    @Test
    void unexpectedErrorReturns500WithoutLeakingDetails() throws Exception {
        when(employeeService.getEmployeeById(1L)).thenThrow(new IllegalStateException("secret db detail"));

        mockMvc.perform(get("/employees/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("An unexpected error occurred. Please try again later."));
    }

    @Test
    void frameworkErrorsKeepTheirOriginalStatus() throws Exception {
        mockMvc.perform(get("/unknown-route"))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists(HttpHeaders.ALLOW));

        mockMvc.perform(post("/employees")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("text")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-token"))
                .andExpect(status().isUnsupportedMediaType());
    }
}
