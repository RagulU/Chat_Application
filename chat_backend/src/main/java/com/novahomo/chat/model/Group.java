package com.novahomo.chat.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "chat_groups")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Group {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private GroupType type;

    @Column(columnDefinition = "TEXT")
    private String topic;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Builder.Default
    private Boolean isArchived = false;

    @Column(columnDefinition = "TEXT")
    private String avatar;

    @Builder.Default
    private Boolean isAdminHelpdesk = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "direct_user_1_id")
    private User directUser1;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "direct_user_2_id")
    private User directUser2;

    @OneToMany(mappedBy = "group", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<GroupMember> members = new HashSet<>();

    @PrePersist
    protected void onCreate() {
        if (id == null || id.isBlank()) {
            id = "group-" + java.util.UUID.randomUUID().toString().substring(0, 8);
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (isArchived == null) {
            isArchived = false;
        }
        if (isAdminHelpdesk == null) {
            isAdminHelpdesk = false;
        }
    }
}
