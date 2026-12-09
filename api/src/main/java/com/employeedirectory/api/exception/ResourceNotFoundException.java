package com.employeedirectory.api.exception;

/**
 * Thrown when a requested entity (such as an employee or department) does not exist.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
