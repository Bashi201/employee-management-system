package com.employeedirectory.api.exception;

import com.employeedirectory.api.dto.ErrorResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Translates application and validation exceptions into consistent JSON error responses.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // Collect first validation error message per field (400)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(error.getField(), error.getDefaultMessage());
        }

        log.warn("Request validation failed on fields: {}", fieldErrors.keySet());
        ErrorResponse body = ErrorResponse.validation("Validation failed for one or more fields.", fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    // Handle malformed JSON or invalid enum/date formats (400)
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableBody(HttpMessageNotReadableException ex) {
        log.warn("Unreadable request body: {}", ex.getMessage());
        return buildError(
                HttpStatus.BAD_REQUEST,
                "Malformed JSON request or invalid field value."
        );
    }

    // Handle wrong types in path/query params like non-numeric IDs (400)
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String message = "Invalid value '" + ex.getValue() + "' for parameter '" + ex.getName() + "'.";
        log.warn("Parameter type mismatch: {}", message);
        return buildError(HttpStatus.BAD_REQUEST, message);
    }

    // Map missing employee/department lookups to 404 Not Found
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return buildError(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    // Map duplicate email errors to 409 Conflict
    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateEmail(DuplicateEmailException ex) {
        // Keep the email address itself out of the logs
        log.warn("Duplicate email conflict");
        return buildError(HttpStatus.CONFLICT, ex.getMessage());
    }

    /**
     * Fallback in case two concurrent requests pass the email check at the same time
     * and the database unique constraint rejects the duplicate insert/update.
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException ex) {
        // Check DB constraint name to return 409 for duplicate email, 400 otherwise
        String detail = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : "";
        if (detail != null && detail.toLowerCase().contains("uq_employee_email")) {
            log.warn("Database unique email constraint triggered");
            return buildError(HttpStatus.CONFLICT, "An employee with that email address already exists.");
        }
        log.error("Database constraint violation: {}", detail);
        return buildError(HttpStatus.BAD_REQUEST, "Request violates a database constraint.");
    }

    // Fallback for anything not handled above: log the stack trace, return a generic 500
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex) throws Exception {
        // Let Spring handle its own errors (404 route, 405 method, 415 media type) as usual
        if (ex instanceof org.springframework.web.ErrorResponse) {
            log.warn("Request rejected: {}", ex.getMessage());
            throw ex;
        }
        log.error("Unexpected error while processing request", ex);
        return buildError(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred. Please try again later."
        );
    }

    // Helper to build a standard ErrorResponse with the given status
    private ResponseEntity<ErrorResponse> buildError(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(ErrorResponse.of(status, message));
    }
}
