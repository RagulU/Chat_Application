package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.Group;
import com.novahomo.chat.model.GroupMember;
import com.novahomo.chat.model.GroupType;
import lombok.*;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GroupResponse {

    private String id;
    private String name;
    private String description;
    private GroupType type;
    private String topic;
    private String createdById;
    private String createdByRole;
    private String createdByName;
    private String createdAt;
    private List<String> adminIds;
    private List<String> memberIds;
    private Boolean isArchived;
    private String avatar;
    private List<String> directUserIds;
    private Boolean isAdminHelpdesk;
    private Long unreadCount;
    private String lastMessageAt;
    private String lastMessagePreview;
    private String lastMessageId;
    private String lastMessageSenderId;
    private String lastMessageSenderName;
    private Boolean lastMessageIsSystem;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public static GroupResponse fromEntity(Group group) {
        if (group == null) return null;

        List<String> adminIds = new ArrayList<>();
        List<String> memberIds = new ArrayList<>();

        if (group.getMembers() != null) {
            for (GroupMember member : group.getMembers()) {
                if (member.getUser() != null) {
                    memberIds.add(member.getUser().getId());
                    if (Boolean.TRUE.equals(member.getIsGroupAdmin())) {
                        adminIds.add(member.getUser().getId());
                    }
                }
            }
        }

        List<String> directUserIds = null;
        if (group.getDirectUser1() != null && group.getDirectUser2() != null) {
            directUserIds = List.of(group.getDirectUser1().getId(), group.getDirectUser2().getId());
        }

        String createdAtStr = group.getCreatedAt() != null ? group.getCreatedAt().format(ISO_FORMATTER) : null;

        return GroupResponse.builder()
                .id(group.getId())
                .name(group.getName())
                .description(group.getDescription())
                .type(group.getType())
                .topic(group.getTopic())
                .createdById(group.getCreatedBy() != null ? group.getCreatedBy().getId() : null)
                .createdByRole(group.getCreatedBy() != null && group.getCreatedBy().getRole() != null
                        ? group.getCreatedBy().getRole().getValue() : null)
                .createdByName(group.getCreatedBy() != null ? group.getCreatedBy().getName() : null)
                .createdAt(createdAtStr)
                .adminIds(adminIds)
                .memberIds(memberIds)
                .isArchived(group.getIsArchived())
                .avatar(group.getAvatar())
                .directUserIds(directUserIds)
                .isAdminHelpdesk(group.getIsAdminHelpdesk())
                .unreadCount(0L)
                .lastMessageAt(createdAtStr)
                .build();
    }
}
