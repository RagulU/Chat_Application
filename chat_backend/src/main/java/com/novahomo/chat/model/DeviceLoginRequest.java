package com.novahomo.chat.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "device_login_requests", indexes = {
        @Index(name = "idx_dev_login_req_status", columnList = "request_status"),
        @Index(name = "idx_dev_login_req_user", columnList = "user_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeviceLoginRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotBlank
    @Column(name = "credential_id", nullable = false, length = 512)
    private String credentialId;

    @NotBlank
    @Column(name = "public_key", nullable = false, columnDefinition = "TEXT")
    private String publicKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_type", nullable = false, length = 32)
    private DeviceAuthType authType;

    @Column(name = "sign_count", nullable = false)
    @Builder.Default
    private long signCount = 0L;

    @NotBlank
    @Column(name = "device_name", nullable = false, length = 180)
    private String deviceName;

    @NotBlank
    @Column(name = "device_type", nullable = false, length = 64)
    private String deviceType;

    @Column(name = "user_agent_summary", length = 255)
    private String userAgentSummary;

    @Column(name = "challenge_hash", nullable = false, length = 128)
    private String challengeHash;

    @Column(name = "reason", length = 500)
    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_status", nullable = false, length = 32)
    @Builder.Default
    private QrRequestStatus requestStatus = QrRequestStatus.PENDING;

    @Column(name = "requested_at", nullable = false, updatable = false)
    private Instant requestedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_user_id")
    private User reviewedBy;

    @Column(name = "review_notes", length = 500)
    private String reviewNotes;

    @PrePersist
    protected void onCreate() {
        if (requestedAt == null) {
            requestedAt = Instant.now();
        }
        if (requestStatus == null) {
            requestStatus = QrRequestStatus.PENDING;
        }
    }
}
