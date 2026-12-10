package com.employeedirectory.api.security;

/**
 * Abstraction for verifying Firebase ID tokens so production uses Firebase Admin SDK
 * and automated tests can substitute a mock or stub verifier.
 */
@FunctionalInterface
public interface FirebaseTokenVerifier {

    VerifiedFirebaseUser verify(String idToken);
}
