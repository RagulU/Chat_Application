package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "call_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CallSession {

    @Id
    @Column(length = 64)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "caller_id", nullable = false)
    private User caller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "callee_id", nullable = false)
    private User callee;

    @Column(nullable = false, length = 20)
    private String callType; // "audio" | "video"

    @Column(nullable = false, length = 20)
    private String status; // "RINGING" | "ACTIVE" | "REJECTED" | "ENDED" | "MISSED"

    @Column(columnDefinition = "TEXT")
    private String offerSdp;

    @Column(columnDefinition = "TEXT")
    private String answerSdp;

    @Column(columnDefinition = "TEXT")
    private String callerIceCandidates;

    @Column(columnDefinition = "TEXT")
    private String calleeIceCandidates;

    @Column(nullable = false)
    private LocalDateTime startedAt;

    private LocalDateTime answeredAt;

    private LocalDateTime endedAt;

    @Column(length = 64)
    private String endedById;

    @PrePersist
    protected void onCreate() {
        if (id == null || id.isBlank()) {
            id = "call-" + java.util.UUID.randomUUID().toString().substring(0, 8);
        }
        if (startedAt == null) {
            startedAt = LocalDateTime.now();
        }
        if (callType == null || callType.isBlank()) {
            callType = "audio";
        }
        if (status == null || status.isBlank()) {
            status = "RINGING";
        }
    }
}
