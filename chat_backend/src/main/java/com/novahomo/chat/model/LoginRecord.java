package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "login_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginRecord {

    @Id
    @Column(length = 64)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 50)
    private String loginTime;

    @Column(length = 50)
    private String logoutTime;

    @Builder.Default
    private Double hoursLogged = 0.0;

    @Column(length = 32)
    private String status; // 'active' | 'completed' | 'overtime' | 'short'

    @Column(length = 64)
    private String ipAddress;

    @Column(length = 100)
    private String device;

    @Column(length = 100)
    private String location;

    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (id == null || id.isBlank()) {
            id = "login-" + java.util.UUID.randomUUID().toString().substring(0, 8);
        }
        if (date == null) {
            date = LocalDate.now();
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "active";
        }
    }
}
