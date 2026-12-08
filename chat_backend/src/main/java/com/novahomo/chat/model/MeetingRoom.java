package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ht_meetings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MeetingRoom {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, unique = true, length = 32)
    private String meetingCode;

    @Column(nullable = false, length = 180)
    private String title;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Column(length = 64)
    private String groupId;

    @Column(nullable = false, length = 24)
    @Builder.Default
    private String status = "LIVE";

    @Column(nullable = false)
    @Builder.Default
    private boolean locked = false;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant scheduledFor;

    private Integer durationMinutes;

    private Instant startedAt;

    private Instant endedAt;

    @PrePersist
    protected void onCreate() {
        if (id == null || id.isBlank()) {
            id = "meet-" + UUID.randomUUID().toString().substring(0, 8);
        }
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (status == null || status.isBlank()) {
            status = "LIVE";
        }
    }
}
