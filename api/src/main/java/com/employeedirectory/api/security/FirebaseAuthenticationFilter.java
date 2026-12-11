package com.employeedirectory.api.security;

import com.employeedirectory.api.dto.ErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Verifies Firebase ID tokens supplied via {@code Authorization: Bearer <token>}
 * on protected API routes ({@code /employees/**} and {@code /departments/**}).
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE - 10)
public class FirebaseAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(FirebaseAuthenticationFilter.class);

    public static final String AUTHENTICATED_USER_ATTR = "firebaseUser";
    private static final String BEARER_PREFIX = "Bearer ";

    private final FirebaseTokenVerifier firebaseTokenVerifier;
    private final ObjectMapper objectMapper;

    public FirebaseAuthenticationFilter(
            FirebaseTokenVerifier firebaseTokenVerifier,
            ObjectMapper objectMapper
    ) {
        this.firebaseTokenVerifier = firebaseTokenVerifier;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // Skip token check for CORS preflight OPTIONS requests
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        // Strip context path if deployed under a subpath
        String path = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && path.startsWith(contextPath)) {
            path = path.substring(contextPath.length());
        }
        // Only protect /employees and /departments routes
        return !(path.equals("/employees")
                || path.startsWith("/employees/")
                || path.equals("/departments")
                || path.startsWith("/departments/"));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        // Expect "Authorization: Bearer <token>" header
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            log.warn("Unauthorized {} {}: missing or invalid Bearer header", request.getMethod(), request.getRequestURI());
            writeUnauthorized(response, "Missing or invalid Authorization Bearer token.");
            return;
        }

        // Reject blank tokens after the "Bearer " prefix
        String token = authHeader.substring(BEARER_PREFIX.length()).trim();
        if (token.isEmpty()) {
            log.warn("Unauthorized {} {}: empty Bearer token", request.getMethod(), request.getRequestURI());
            writeUnauthorized(response, "Authorization Bearer token must not be empty.");
            return;
        }

        try {
            // Verify JWT, attach user info to request, and continue to controller
            VerifiedFirebaseUser user = firebaseTokenVerifier.verify(token);
            log.debug("Authenticated user uid={} for {} {}", user.uid(), request.getMethod(), request.getRequestURI());
            request.setAttribute(AUTHENTICATED_USER_ATTR, user);
            filterChain.doFilter(request, response);
        } catch (InvalidFirebaseTokenException ex) {
            log.warn("Unauthorized {} {}: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
            writeUnauthorized(response, ex.getMessage());
        }
    }

    // Write JSON 401 response directly since filters run before Spring MVC handlers
    private void writeUnauthorized(HttpServletResponse response, String message) throws IOException {
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        ErrorResponse error = ErrorResponse.of(HttpStatus.UNAUTHORIZED, message);
        objectMapper.writeValue(response.getWriter(), error);
    }
}
