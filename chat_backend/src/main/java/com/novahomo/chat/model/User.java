package com.novahomo.chat.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @Column(length = 64)
    private String id;

    @Column(unique = true, length = 64)
    private String employeeId;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 64)
    private String username;

    @Column(nullable = false, unique = true, length = 128)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Column(columnDefinition = "TEXT")
    private String avatar;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserPresence presence;

    @Column(length = 100)
    private String department;

    @Column(length = 100)
    private String title;

    private LocalDateTime joinedAt;

    private LocalDateTime promotedAt;

    @Column(length = 50)
    private String phone;

    @Column(length = 100)
    private String lastLogin;

    @Column(length = 100)
    private String shiftHours;

    @Builder.Default
    private Boolean passwordChanged = false;

    private LocalDateTime passwordChangedAt;

    @Column(columnDefinition = "TEXT")
    private String chatBackground;

    @Builder.Default
    private Boolean registrationCompleted = true;

    @Column(length = 500)
    private String rejectedReason;

    @Builder.Default
    private Integer failedLoginAttempts = 0;

    private Instant lockoutUntil;

    private Instant tokensInvalidBefore;

    private Instant approvedAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (id == null || id.isBlank()) {
            id = "user-" + java.util.UUID.randomUUID().toString().substring(0, 8);
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (joinedAt == null) {
            joinedAt = LocalDateTime.now();
        }
        if (status == null) {
            status = UserStatus.ACTIVE;
        }
        if (presence == null) {
            presence = UserPresence.ONLINE;
        }
        if (role == null) {
            role = UserRole.EMPLOYEE;
        }
        if (passwordChanged == null) {
            passwordChanged = false;
        }
        if (registrationCompleted == null) {
            registrationCompleted = true;
        }
        if (failedLoginAttempts == null) {
            failedLoginAttempts = 0;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
