package com.employeedirectory.api;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.employeedirectory.api.dto.EmployeeRequest;
import com.employeedirectory.api.entity.Department;
import com.employeedirectory.api.entity.Employee;
import com.employeedirectory.api.entity.EmployeeChange;
import com.employeedirectory.api.entity.EmployeeStatus;
import com.employeedirectory.api.repository.DepartmentRepository;
import com.employeedirectory.api.repository.EmployeeChangeRepository;
import com.employeedirectory.api.repository.EmployeeRepository;
import com.employeedirectory.api.security.FirebaseTokenVerifier;
import com.employeedirectory.api.security.InvalidFirebaseTokenException;
import com.employeedirectory.api.security.VerifiedFirebaseUser;
import jakarta.validation.ValidatorFactory;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class EmployeeDirectoryIntegrationTest {

    private static final String VALID_AUTH_HEADER = "Bearer valid-token";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ValidatorFactory validatorFactory;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private EmployeeChangeRepository employeeChangeRepository;

    @MockitoBean
    private FirebaseTokenVerifier firebaseTokenVerifier;

    private Department engineering;
    private Department humanResources;
    private Department finance;
    private Employee alice;

    @BeforeEach
    void setUp() {
        when(firebaseTokenVerifier.verify("valid-token"))
                .thenReturn(new VerifiedFirebaseUser("uid-test", "hr.admin@company.com"));
        when(firebaseTokenVerifier.verify("invalid-token"))
                .thenThrow(new InvalidFirebaseTokenException("Invalid or expired Firebase ID token."));

        employeeChangeRepository.deleteAll();
        employeeRepository.deleteAll();
        departmentRepository.deleteAll();

        humanResources = departmentRepository.save(new Department("Human Resources", "HR operations"));
        engineering = departmentRepository.save(new Department("Engineering", "Software development"));
        finance = departmentRepository.save(new Department("Finance", "Accounting and budgeting"));

        alice = saveEmployee("Alice Perera", "alice.perera@company.com", "Senior Engineer", engineering,
                LocalDate.of(2022, 3, 14), EmployeeStatus.ACTIVE);
        saveEmployee("Kasun Silva", "kasun.silva@company.com", "DevOps Engineer", engineering,
                LocalDate.of(2023, 7, 1), EmployeeStatus.ACTIVE);
        saveEmployee("Nimali Fernando", "nimali.fernando@company.com", "HR Manager", humanResources,
                LocalDate.of(2021, 1, 18), EmployeeStatus.ACTIVE);
    }

    private Employee saveEmployee(
            String name,
            String email,
            String jobTitle,
            Department department,
            LocalDate hireDate,
            EmployeeStatus status
    ) {
        Employee employee = new Employee();
        employee.setName(name);
        employee.setEmail(email);
        employee.setJobTitle(jobTitle);
        employee.setDepartment(department);
        employee.setHireDate(hireDate);
        employee.setStatus(status);
        return employeeRepository.save(employee);
    }

    @Test
    void protectedEndpointsRejectMissingOrInvalidTokensAndAllowOptionsPreflight() throws Exception {
        // Missing token on /employees -> 401
        mockMvc.perform(get("/employees")
                        .header("Origin", "http://localhost:5173"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"))
                .andExpect(jsonPath("$.status").value(401));

        // Missing token on /departments -> 401
        mockMvc.perform(get("/departments"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        // Invalid token on POST /employees -> 401
        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid or expired Firebase ID token."));

        // OPTIONS preflight without token -> 200 OK
        mockMvc.perform(options("/employees")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    @Test
    void hireDateValidationAcceptsTodayInEveryTimeZoneButRejectsLaterDates() {
        // Clock sits in the earliest time zone, so "today" for any user is never "future"
        assertEquals(ZoneOffset.ofHours(14), validatorFactory.getClockProvider().getClock().getZone());

        LocalDate latestToday = LocalDate.now(ZoneOffset.ofHours(14));
        assertTrue(validatorFactory.getValidator().validateProperty(requestHiredOn(latestToday), "hireDate").isEmpty());
        assertFalse(validatorFactory.getValidator()
                .validateProperty(requestHiredOn(latestToday.plusDays(1)), "hireDate").isEmpty());
    }

    private static EmployeeRequest requestHiredOn(LocalDate hireDate) {
        return new EmployeeRequest("Name", "name@company.com", "Engineer", 1L, hireDate, EmployeeStatus.ACTIVE);
    }

    @Test
    void listDepartmentsReturnsAlphabeticallySortedDepartments() throws Exception {
        mockMvc.perform(get("/departments")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].departmentName").value("Engineering"))
                .andExpect(jsonPath("$[1].departmentName").value("Finance"))
                .andExpect(jsonPath("$[2].departmentName").value("Human Resources"));
    }

    @Test
    void listEmployeesSupportsAllSearchFilterAndCombinedQueries() throws Exception {
        // List all
        mockMvc.perform(get("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].name").value("Alice Perera"))
                .andExpect(jsonPath("$[1].name").value("Kasun Silva"))
                .andExpect(jsonPath("$[2].name").value("Nimali Fernando"));

        // Search by name (case-insensitive partial match)
        mockMvc.perform(get("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .param("name", "ALI"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("Alice Perera"))
                .andExpect(jsonPath("$[1].name").value("Nimali Fernando"));

        // Filter by department
        mockMvc.perform(get("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .param("departmentId", engineering.getDepartmentId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].name").value("Alice Perera"))
                .andExpect(jsonPath("$[1].name").value("Kasun Silva"));

        // Combined name search + department filter
        mockMvc.perform(get("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .param("name", "ali")
                        .param("departmentId", humanResources.getDepartmentId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Nimali Fernando"));
    }

    @Test
    void getEmployeeByIdReturns200And404WhenMissing() throws Exception {
        mockMvc.perform(get("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.employeeId").value(alice.getEmployeeId()))
                .andExpect(jsonPath("$.email").value("alice.perera@company.com"))
                .andExpect(jsonPath("$.departmentName").value("Engineering"));

        mockMvc.perform(get("/employees/{id}", 99999L)
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void createEmployeeHandles201Invalid400AndDuplicateEmail409() throws Exception {
        // Valid creation -> 201 Created + persisted
        String validPayload = """
                {
                  "name": "Ruwan Bandara",
                  "email": "RUWAN.BANDARA@company.com",
                  "jobTitle": "Financial Analyst",
                  "departmentId": %d,
                  "hireDate": "2024-09-05",
                  "status": "ACTIVE"
                }
                """.formatted(finance.getDepartmentId());

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.email").value("ruwan.bandara@company.com"))
                .andExpect(jsonPath("$.departmentName").value("Finance"));

        assertEquals(4, employeeRepository.count());

        // Invalid payload -> 400 Bad Request
        String invalidPayload = """
                {
                  "name": "",
                  "email": "invalid-email",
                  "jobTitle": "",
                  "departmentId": null,
                  "hireDate": null,
                  "status": null
                }
                """;

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists());

        // Duplicate email (case-insensitive) -> 409 Conflict
        String duplicatePayload = """
                {
                  "name": "Duplicate Alice",
                  "email": "ALICE.PERERA@COMPANY.COM",
                  "jobTitle": "Engineer",
                  "departmentId": %d,
                  "hireDate": "2025-01-10",
                  "status": "ACTIVE"
                }
                """.formatted(engineering.getDepartmentId());

        mockMvc.perform(post("/employees")
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicatePayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void deleteEmployeeRemovesEmployeeAndChangeHistory() throws Exception {
        EmployeeChange change = new EmployeeChange();
        change.setEmployee(alice);
        change.setOldDepartment("Engineering");
        change.setNewDepartment("Engineering");
        change.setOldJobTitle("Engineer");
        change.setNewJobTitle("Senior Engineer");
        employeeChangeRepository.save(change);

        mockMvc.perform(delete("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isNotFound());

        assertEquals(0, employeeChangeRepository.count());
        assertEquals(2, employeeRepository.count());

        mockMvc.perform(delete("/employees/{id}", 99999L)
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isNotFound());
    }

    @Test
    void updateEmployeeHandles200Conflict409AndConditionalEmployeeChangeRecording() throws Exception {
        // 1. Update without department or job title change -> 200 OK, NO Employee_Change recorded
        String nonAuditUpdate = """
                {
                  "name": "Alice Perera-Updated",
                  "email": "alice.perera@company.com",
                  "jobTitle": "Senior Engineer",
                  "departmentId": %d,
                  "hireDate": "2022-03-14",
                  "status": "INACTIVE"
                }
                """.formatted(engineering.getDepartmentId());

        mockMvc.perform(put("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(nonAuditUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Perera-Updated"))
                .andExpect(jsonPath("$.status").value("INACTIVE"));

        assertEquals(0, employeeChangeRepository.count());

        // 2. Duplicate email conflict (using Kasun's email) -> 409 Conflict
        String conflictUpdate = """
                {
                  "name": "Alice Perera-Updated",
                  "email": "KASUN.SILVA@company.com",
                  "jobTitle": "Staff Engineer",
                  "departmentId": %d,
                  "hireDate": "2022-03-14",
                  "status": "ACTIVE"
                }
                """.formatted(finance.getDepartmentId());

        mockMvc.perform(put("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(conflictUpdate))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        assertEquals(0, employeeChangeRepository.count());

        // 3. Update job title only -> 1 Employee_Change row recorded
        String titleUpdate = """
                {
                  "name": "Alice Perera-Updated",
                  "email": "alice.perera@company.com",
                  "jobTitle": "Staff Engineer",
                  "departmentId": %d,
                  "hireDate": "2022-03-14",
                  "status": "ACTIVE"
                }
                """.formatted(engineering.getDepartmentId());

        mockMvc.perform(put("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(titleUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Staff Engineer"));

        // 4. Update department only -> 2nd Employee_Change row recorded
        String departmentUpdate = """
                {
                  "name": "Alice Perera-Updated",
                  "email": "alice.perera@company.com",
                  "jobTitle": "Staff Engineer",
                  "departmentId": %d,
                  "hireDate": "2022-03-14",
                  "status": "ACTIVE"
                }
                """.formatted(finance.getDepartmentId());

        mockMvc.perform(put("/employees/{id}", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(departmentUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departmentName").value("Finance"));

        // History endpoint returns the same two rows, newest first
        mockMvc.perform(get("/employees/{id}/changes", alice.getEmployeeId())
                        .header(HttpHeaders.AUTHORIZATION, VALID_AUTH_HEADER))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].newDepartment").value("Finance"))
                .andExpect(jsonPath("$[1].newJobTitle").value("Staff Engineer"));

        List<EmployeeChange> changes = employeeChangeRepository
                .findByEmployeeEmployeeIdOrderByChangedAtDescChangeIdDesc(alice.getEmployeeId());
        assertEquals(2, changes.size());

        // Most recent change: department change Engineering -> Finance
        assertEquals("Engineering", changes.get(0).getOldDepartment());
        assertEquals("Finance", changes.get(0).getNewDepartment());
        assertEquals("Staff Engineer", changes.get(0).getOldJobTitle());
        assertEquals("Staff Engineer", changes.get(0).getNewJobTitle());

        // Earlier change: job title change Senior Engineer -> Staff Engineer
        assertEquals("Engineering", changes.get(1).getOldDepartment());
        assertEquals("Engineering", changes.get(1).getNewDepartment());
        assertEquals("Senior Engineer", changes.get(1).getOldJobTitle());
        assertEquals("Staff Engineer", changes.get(1).getNewJobTitle());
    }
}
