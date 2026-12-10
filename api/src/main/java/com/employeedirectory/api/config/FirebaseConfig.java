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

    @Bean
    public FirebaseApp firebaseApp(
            @Value("${app.firebase.project-id:}") String projectId,
            @Value("${app.firebase.credentials-path:}") String credentialsPath
    ) throws IOException {
        // Reuse existing app instance if already initialized (e.g., restarts/tests)
        if (!FirebaseApp.getApps().isEmpty()) {
            return FirebaseApp.getInstance();
        }

        GoogleCredentials credentials = loadCredentials(credentialsPath);
        FirebaseOptions.Builder optionsBuilder = FirebaseOptions.builder()
                .setCredentials(credentials);

        // Apply explicit project ID when configured separately from credentials
        if (projectId != null && !projectId.isBlank()) {
            optionsBuilder.setProjectId(projectId.trim());
        }

        return FirebaseApp.initializeApp(optionsBuilder.build());
    }

    @Bean
    public FirebaseTokenVerifier firebaseTokenVerifier(FirebaseApp firebaseApp) {
        // Verify Firebase JWT and map SDK errors to our 401 exception
        return idToken -> {
            try {
                FirebaseToken decoded = FirebaseAuth.getInstance().verifyIdToken(idToken);
                return new VerifiedFirebaseUser(decoded.getUid(), decoded.getEmail());
            } catch (FirebaseAuthException | IllegalArgumentException ex) {
                throw new InvalidFirebaseTokenException("Invalid or expired Firebase ID token.", ex);
            }
        };
    }

    private GoogleCredentials loadCredentials(String credentialsPath) throws IOException {
        // Use explicit service-account JSON if set; otherwise fall back to ADC
        if (credentialsPath != null && !credentialsPath.isBlank()) {
            Path path = Path.of(credentialsPath.trim());
            if (!Files.exists(path)) {
                throw new IllegalStateException("Firebase credentials file not found at: " + path.toAbsolutePath());
            }
            try (InputStream stream = Files.newInputStream(path)) {
                return GoogleCredentials.fromStream(stream);
            }
        }
        return GoogleCredentials.getApplicationDefault();
    }
}
