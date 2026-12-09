package com.employeedirectory.api.exception;

/**
 * Thrown when creating or updating an employee with an email address already in use.
 */
public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException(String email) {
        super("An employee with email '" + email + "' already exists.");
    }
}
