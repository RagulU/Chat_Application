package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(
    name = "ht_meeting_participants",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_ht_meet_participant", columnNames = {"meeting_id", "user_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MeetingParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "meeting_id", nullable = false)
    private MeetingRoom meeting;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean micMuted = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean cameraOff = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean screenSharing = false;

    @Column(nullable = false)
    @Builder.Default
    private boolean handRaised = false;

    @Column(nullable = false)
    private Instant joinedAt;

    private Instant leftAt;

    private Instant lastHeartbeatAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        if (joinedAt == null) joinedAt = now;
        if (lastHeartbeatAt == null) lastHeartbeatAt = now;
    }
}
