package com.employeedirectory.api.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Audit record in {@code employee_change} tracking department and job-title updates.
 */
@Entity
@Table(name = "employee_change")
public class EmployeeChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "change_id")
    private Long changeId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    @Column(name = "old_department", length = 100)
    private String oldDepartment;

    @Column(name = "new_department", length = 100)
    private String newDepartment;

    @Column(name = "old_job_title", length = 100)
    private String oldJobTitle;

    @Column(name = "new_job_title", length = 100)
    private String newJobTitle;

    @Column(name = "changed_at", nullable = false)
    private LocalDateTime changedAt;

    public EmployeeChange() {
    }

    // Auto-fill timestamp right before INSERT if caller left it null
    @PrePersist
    void assignTimestampIfMissing() {
        if (this.changedAt == null) {
            this.changedAt = LocalDateTime.now();
        }
    }

    public Long getChangeId() {
        return changeId;
    }

    public void setChangeId(Long changeId) {
        this.changeId = changeId;
    }

    public Employee getEmployee() {
        return employee;
    }

    public void setEmployee(Employee employee) {
        this.employee = employee;
    }

    public String getOldDepartment() {
        return oldDepartment;
    }

    public void setOldDepartment(String oldDepartment) {
        this.oldDepartment = oldDepartment;
    }

    public String getNewDepartment() {
        return newDepartment;
    }

    public void setNewDepartment(String newDepartment) {
        this.newDepartment = newDepartment;
    }

    public String getOldJobTitle() {
        return oldJobTitle;
    }

    public void setOldJobTitle(String oldJobTitle) {
        this.oldJobTitle = oldJobTitle;
    }

    public String getNewJobTitle() {
        return newJobTitle;
    }

    public void setNewJobTitle(String newJobTitle) {
        this.newJobTitle = newJobTitle;
    }

    public LocalDateTime getChangedAt() {
        return changedAt;
    }

    public void setChangedAt(LocalDateTime changedAt) {
        this.changedAt = changedAt;
    }
}
