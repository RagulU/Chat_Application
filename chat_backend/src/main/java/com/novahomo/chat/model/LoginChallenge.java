package com.novahomo.chat.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "login_challenges", indexes = {
        @Index(name = "idx_login_challenges_expires", columnList = "expires_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginChallenge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotBlank
    @Column(name = "challenge_hash", nullable = false, unique = true, length = 128)
    private String challengeHash;

    @NotBlank
    @Column(name = "session_binding_hash", nullable = false, unique = true, length = 128)
    private String sessionBindingHash;

    @Column(name = "webauthn_challenge", length = 255)
    private String webauthnChallenge;

    @Column(name = "device_verified", nullable = false)
    @Builder.Default
    private boolean deviceVerified = false;

    @Column(name = "verified_device_credential_id", length = 512)
    private String verifiedDeviceCredentialId;

    @Column(name = "device_proof_token_hash", length = 128)
    private String deviceProofTokenHash;

    @NotNull
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used", nullable = false)
    @Builder.Default
    private boolean used = false;

    @Column(name = "desktop_claimed", nullable = false)
    @Builder.Default
    private boolean desktopClaimed = false;

    @Column(name = "authenticated_at")
    private Instant authenticatedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
