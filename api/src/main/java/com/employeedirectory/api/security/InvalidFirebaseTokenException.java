package com.employeedirectory.api.security;

/**
 * Thrown when a Firebase ID token is missing, malformed, expired, or fails verification.
 */
public class InvalidFirebaseTokenException extends RuntimeException {

    public InvalidFirebaseTokenException(String message) {
        super(message);
    }

    public InvalidFirebaseTokenException(String message, Throwable cause) {
        super(message, cause);
    }
}
