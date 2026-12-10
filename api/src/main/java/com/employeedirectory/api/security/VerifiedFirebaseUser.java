package com.employeedirectory.api.security;

/**
 * Authenticated user identity extracted from a verified Firebase ID token.
 */
public record VerifiedFirebaseUser(String uid, String email) {
}
