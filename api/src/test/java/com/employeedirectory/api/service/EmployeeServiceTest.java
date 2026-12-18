package com.employeedirectory.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.employeedirectory.api.dto.EmployeeChangeResponse;
import com.employeedirectory.api.dto.EmployeeRequest;
import com.employeedirectory.api.dto.EmployeeResponse;
import com.employeedirectory.api.entity.Department;
import com.employeedirectory.api.entity.Employee;
import com.employeedirectory.api.entity.EmployeeChange;
import com.employeedirectory.api.entity.EmployeeStatus;
import com.employeedirectory.api.exception.DuplicateEmailException;
import com.employeedirectory.api.exception.ResourceNotFoundException;
import com.employeedirectory.api.repository.DepartmentRepository;
import com.employeedirectory.api.repository.EmployeeChangeRepository;
import com.employeedirectory.api.repository.EmployeeRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;

@ExtendWith(MockitoExtension.class)
class EmployeeServiceTest {

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private EmployeeChangeRepository employeeChangeRepository;

    @InjectMocks
    private EmployeeService employeeService;

    private static Department makeDepartment(Long id, String name) {
        Department dept = new Department(name, name + " description");
        dept.setDepartmentId(id);
        return dept;
    }

    private static Employee makeEmployee(Long id, String name, String email, String jobTitle, Department dept) {
        Employee emp = new Employee();
        emp.setEmployeeId(id);
        emp.setName(name);
        emp.setEmail(email);
        emp.setJobTitle(jobTitle);
        emp.setDepartment(dept);
        emp.setHireDate(LocalDate.of(2023, 5, 1));
        emp.setStatus(EmployeeStatus.ACTIVE);
        return emp;
    }

    @Test
    void getEmployeesNormalizesBlankNameAndMapsResults() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee alice = makeEmployee(10L, "Alice Perera", "alice@company.com", "Engineer", eng);
        when(employeeRepository.searchEmployees(null, 1L)).thenReturn(List.of(alice));

        List<EmployeeResponse> result = employeeService.getEmployees("   ", 1L);

        assertEquals(1, result.size());
        assertEquals("Alice Perera", result.get(0).name());
        assertEquals("Engineering", result.get(0).departmentName());
        verify(employeeRepository).searchEmployees(null, 1L);
    }

    @Test
    void getEmployeeByIdReturnsResponseOrThrowsWhenMissing() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee alice = makeEmployee(10L, "Alice Perera", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findByIdWithDepartment(10L)).thenReturn(Optional.of(alice));
        when(employeeRepository.findByIdWithDepartment(999L)).thenReturn(Optional.empty());

        EmployeeResponse found = employeeService.getEmployeeById(10L);
        assertEquals(10L, found.employeeId());
        assertEquals("alice@company.com", found.email());

        assertThrows(ResourceNotFoundException.class, () -> employeeService.getEmployeeById(999L));
    }

    @Test
    void createEmployeeNormalizesFieldsAndSaves() {
        Department eng = makeDepartment(1L, "Engineering");
        when(employeeRepository.existsByEmailIgnoreCase("nuwan@company.com")).thenReturn(false);
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(eng));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> {
            Employee saved = inv.getArgument(0);
            saved.setEmployeeId(42L);
            return saved;
        });

        EmployeeRequest req = new EmployeeRequest(
                "  Nuwan Silva  ",
                "  NUWAN@Company.com ",
                "  Backend Engineer  ",
                1L,
                LocalDate.of(2025, 1, 10),
                EmployeeStatus.ACTIVE
        );

        EmployeeResponse res = employeeService.createEmployee(req);

        assertEquals(42L, res.employeeId());
        assertEquals("Nuwan Silva", res.name());
        assertEquals("nuwan@company.com", res.email());
        assertEquals("Backend Engineer", res.jobTitle());
        assertEquals("Engineering", res.departmentName());
    }

    @Test
    void createEmployeeThrowsOnDuplicateEmail() {
        when(employeeRepository.existsByEmailIgnoreCase("alice@company.com")).thenReturn(true);

        EmployeeRequest req = new EmployeeRequest(
                "Alice",
                "ALICE@company.com",
                "Engineer",
                1L,
                LocalDate.of(2025, 1, 10),
                EmployeeStatus.ACTIVE
        );

        assertThrows(DuplicateEmailException.class, () -> employeeService.createEmployee(req));
        verify(employeeRepository, never()).save(any());
    }

    @Test
    void updateEmployeeThrowsOnDuplicateEmailForDifferentEmployee() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee existing = makeEmployee(10L, "Alice", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findByIdWithDepartment(10L)).thenReturn(Optional.of(existing));
        when(employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot("kasun@company.com", 10L))
                .thenReturn(true);

        EmployeeRequest req = new EmployeeRequest(
                "Alice",
                "kasun@company.com",
                "Engineer",
                1L,
                LocalDate.of(2023, 5, 1),
                EmployeeStatus.ACTIVE
        );

        assertThrows(DuplicateEmailException.class, () -> employeeService.updateEmployee(10L, req));
        verify(employeeRepository, never()).save(any());
        verify(employeeChangeRepository, never()).save(any());
    }

    @Test
    void updateEmployeeSkipsChangeHistoryWhenDepartmentAndTitleUnchanged() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee existing = makeEmployee(10L, "Alice", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findByIdWithDepartment(10L)).thenReturn(Optional.of(existing));
        when(employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot("alice.new@company.com", 10L))
                .thenReturn(false);
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(eng));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> inv.getArgument(0));

        EmployeeRequest req = new EmployeeRequest(
                "Alice Updated",
                "alice.new@company.com",
                "Engineer",
                1L,
                LocalDate.of(2023, 5, 1),
                EmployeeStatus.INACTIVE
        );

        EmployeeResponse res = employeeService.updateEmployee(10L, req);

        assertEquals("Alice Updated", res.name());
        assertEquals(EmployeeStatus.INACTIVE, res.status());
        verify(employeeChangeRepository, never()).save(any());
    }

    @Test
    void updateEmployeeRecordsChangeHistoryWhenDepartmentOrJobTitleChanges() {
        Department eng = makeDepartment(1L, "Engineering");
        Department hr = makeDepartment(2L, "Human Resources");
        Employee existing = makeEmployee(10L, "Alice", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findByIdWithDepartment(10L)).thenReturn(Optional.of(existing));
        when(employeeRepository.existsByEmailIgnoreCaseAndEmployeeIdNot("alice@company.com", 10L))
                .thenReturn(false);
        when(departmentRepository.findById(2L)).thenReturn(Optional.of(hr));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> inv.getArgument(0));

        EmployeeRequest req = new EmployeeRequest(
                "Alice",
                "alice@company.com",
                "HR Lead",
                2L,
                LocalDate.of(2023, 5, 1),
                EmployeeStatus.ACTIVE
        );

        employeeService.updateEmployee(10L, req);

        ArgumentCaptor<EmployeeChange> captor = ArgumentCaptor.forClass(EmployeeChange.class);
        verify(employeeChangeRepository).save(captor.capture());
        EmployeeChange change = captor.getValue();
        assertEquals("Engineering", change.getOldDepartment());
        assertEquals("Human Resources", change.getNewDepartment());
        assertEquals("Engineer", change.getOldJobTitle());
        assertEquals("HR Lead", change.getNewJobTitle());
    }

    @Test
    void getEmployeeChangesMapsHistoryNewestFirst() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee alice = makeEmployee(10L, "Alice", "alice@company.com", "Lead", eng);
        EmployeeChange newer = new EmployeeChange();
        newer.setChangeId(2L);
        newer.setEmployee(alice);
        newer.setOldDepartment("Engineering");
        newer.setNewDepartment("Engineering");
        newer.setOldJobTitle("Engineer");
        newer.setNewJobTitle("Lead");
        newer.setChangedAt(LocalDateTime.of(2025, 6, 1, 9, 0));
        when(employeeRepository.existsById(10L)).thenReturn(true);
        when(employeeChangeRepository.findByEmployeeEmployeeIdOrderByChangedAtDescChangeIdDesc(10L))
                .thenReturn(List.of(newer));

        List<EmployeeChangeResponse> history = employeeService.getEmployeeChanges(10L);

        assertEquals(1, history.size());
        assertEquals(2L, history.get(0).changeId());
        assertEquals("Engineer", history.get(0).oldJobTitle());
        assertEquals("Lead", history.get(0).newJobTitle());
        // Server-local time is sent with its offset so browsers in other zones show the right time
        assertEquals(LocalDateTime.of(2025, 6, 1, 9, 0).atZone(ZoneId.systemDefault()).toOffsetDateTime(),
                history.get(0).changedAt());
    }

    @Test
    void getEmployeeChangesThrowsWhenEmployeeMissing() {
        when(employeeRepository.existsById(999L)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> employeeService.getEmployeeChanges(999L));
    }

    @Test
    void deleteEmployeeRemovesChangeHistoryThenEmployee() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee existing = makeEmployee(10L, "Alice", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findById(10L)).thenReturn(Optional.of(existing));

        employeeService.deleteEmployee(10L);

        InOrder order = inOrder(employeeChangeRepository, employeeRepository);
        order.verify(employeeChangeRepository).deleteByEmployeeEmployeeId(10L);
        order.verify(employeeRepository).delete(existing);
    }

    @Test
    void deleteEmployeeThrowsWhenMissing() {
        when(employeeRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> employeeService.deleteEmployee(999L));
        verify(employeeChangeRepository, never()).deleteByEmployeeEmployeeId(any());
        verify(employeeRepository, never()).delete(any());
    }

    @Test
    void updateEmployeeRethrowsWhenAuditSaveFails() {
        Department eng = makeDepartment(1L, "Engineering");
        Employee existing = makeEmployee(10L, "Alice", "alice@company.com", "Engineer", eng);
        when(employeeRepository.findByIdWithDepartment(10L)).thenReturn(Optional.of(existing));
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(eng));
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> inv.getArgument(0));
        DataAccessResourceFailureException dbError = new DataAccessResourceFailureException("db down");
        when(employeeChangeRepository.save(any())).thenThrow(dbError);

        EmployeeRequest req = new EmployeeRequest(
                "Alice", "alice@company.com", "Lead Engineer", 1L, LocalDate.of(2023, 5, 1), EmployeeStatus.ACTIVE);

        assertSame(dbError, assertThrows(DataAccessResourceFailureException.class,
                () -> employeeService.updateEmployee(10L, req)));
    }
}
