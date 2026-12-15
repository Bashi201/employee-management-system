package com.employeedirectory.api.config;

import com.employeedirectory.api.security.FirebaseTokenVerifier;
import com.employeedirectory.api.security.InvalidFirebaseTokenException;
import com.employeedirectory.api.security.VerifiedFirebaseUser;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import com.google.firebase.auth.FirebaseToken;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Initializes the Firebase Admin SDK from environment configuration and exposes
 * the {@link FirebaseTokenVerifier} bean backed by {@link FirebaseAuth}.
 */
@Configuration
@ConditionalOnProperty(name = "app.firebase.enabled", havingValue = "true", matchIfMissing = true)
public class FirebaseConfig {

    private static final Logger log = LoggerFactory.getLogger(FirebaseConfig.class);

    @Bean
    public FirebaseApp firebaseApp(
            @Value("${app.firebase.project-id:}") String projectId,
            @Value("${app.firebase.credentials-path:}") String credentialsPath
    ) throws IOException {
        // Reuse existing app instance if already initialized (e.g., restarts/tests)
        if (!FirebaseApp.getApps().isEmpty()) {
            log.info("Reusing existing FirebaseApp instance");
            return FirebaseApp.getInstance();
        }

        GoogleCredentials credentials = loadCredentials(credentialsPath);
        FirebaseOptions.Builder optionsBuilder = FirebaseOptions.builder()
                .setCredentials(credentials);

        // Apply explicit project ID when configured separately from credentials
        if (projectId != null && !projectId.isBlank()) {
            optionsBuilder.setProjectId(projectId.trim());
        }

        FirebaseApp app = FirebaseApp.initializeApp(optionsBuilder.build());
        log.info("Initialized FirebaseApp (projectId={})",
                projectId != null && !projectId.isBlank() ? projectId.trim() : "from-credentials");
        return app;
    }

    @Bean
    public FirebaseTokenVerifier firebaseTokenVerifier(FirebaseApp firebaseApp) {
        // Verify Firebase JWT and map SDK errors to our 401 exception
        return idToken -> {
            try {
                FirebaseToken decoded = FirebaseAuth.getInstance().verifyIdToken(idToken);
                return new VerifiedFirebaseUser(decoded.getUid(), decoded.getEmail());
            } catch (FirebaseAuthException | IllegalArgumentException ex) {
                log.warn("Firebase token verification failed: {}", ex.getMessage());
                throw new InvalidFirebaseTokenException("Invalid or expired Firebase ID token.", ex);
            }
        };
    }

    private GoogleCredentials loadCredentials(String credentialsPath) throws IOException {
        // Use explicit service-account JSON if set; otherwise fall back to ADC
        if (credentialsPath != null && !credentialsPath.isBlank()) {
            Path path = resolveCredentialsPath(credentialsPath.trim());
            log.info("Loading Firebase credentials from configured path");
            try (InputStream stream = Files.newInputStream(path)) {
                return GoogleCredentials.fromStream(stream);
            } catch (IOException ex) {
                log.error("Could not read Firebase credentials file; check GOOGLE_APPLICATION_CREDENTIALS");
                throw ex;
            }
        }
        log.info("Loading Firebase credentials from Application Default Credentials");
        try {
            return GoogleCredentials.getApplicationDefault();
        } catch (IOException ex) {
            log.error("No default Firebase credentials found; set GOOGLE_APPLICATION_CREDENTIALS");
            throw ex;
        }
    }

    private Path resolveCredentialsPath(String credentialsPath) {
        Path path = Path.of(credentialsPath);
        if (Files.exists(path)) {
            return path;
        }
        // Support running from the repository root (e.g. default IntelliJ Run Configuration)
        if (!path.isAbsolute()) {
            Path moduleRelative = Path.of("api").resolve(path);
            if (Files.exists(moduleRelative)) {
                return moduleRelative;
            }
        }
        throw new IllegalStateException("Firebase credentials file not found at: " + path.toAbsolutePath());
    }
}
