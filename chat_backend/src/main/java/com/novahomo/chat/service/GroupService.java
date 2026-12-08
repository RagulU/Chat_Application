package com.novahomo.chat.service;

import com.novahomo.chat.dto.request.CreateGroupRequest;
import com.novahomo.chat.dto.response.GroupResponse;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.GroupMemberRepository;
import com.novahomo.chat.repository.GroupRepository;
import com.novahomo.chat.repository.MessageRepository;
import com.novahomo.chat.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class GroupService {

    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;
    private final AuditLogService auditLogService;
    private final SimpMessagingTemplate messagingTemplate;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private boolean isAdminOrTL(User user) {
        return user != null && (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.TL);
    }

    private String roleLabel(User user) {
        return (user != null && user.getRole() == UserRole.TL) ? "TL" : "Admin";
    }

    private GroupResponse enrichGroupResponse(Group group, User currentUser) {
        GroupResponse response = GroupResponse.fromEntity(group);
        if (response == null) return null;

        boolean hasAccess = isAdminOrTL(currentUser)
                || group.getType() == GroupType.PUBLIC
                || Boolean.TRUE.equals(group.getIsAdminHelpdesk())
                || (currentUser != null && response.getMemberIds() != null && response.getMemberIds().contains(currentUser.getId()));

        if (hasAccess) {
            if (currentUser != null) {
                long unread = messageRepository.countUnreadMessagesForUser(group.getId(), currentUser.getId());
                response.setUnreadCount(unread);
            }
            messageRepository.findTopByGroupIdOrderByCreatedAtDesc(group.getId()).ifPresent(lastMsg -> {
                if (lastMsg.getCreatedAt() != null) {
                    response.setLastMessageAt(lastMsg.getCreatedAt().format(ISO_FORMATTER));
                }
                String preview = (lastMsg.getContent() != null && !lastMsg.getContent().isBlank())
                        ? lastMsg.getContent()
                        : "Sent an attachment";
                response.setLastMessagePreview(preview);
                response.setLastMessageId(lastMsg.getId());
                response.setLastMessageSenderId(lastMsg.getSender() != null ? lastMsg.getSender().getId() : null);
                response.setLastMessageSenderName(lastMsg.getSender() != null ? lastMsg.getSender().getName() : null);
                response.setLastMessageIsSystem(Boolean.TRUE.equals(lastMsg.getIsSystem()));
            });
        }
        return response;
    }

    @Transactional(readOnly = true)
    public List<GroupResponse> getGroupsForUser(User user) {
        List<Group> visibleGroups;
        if (isAdminOrTL(user)) {
            visibleGroups = groupRepository.findAll().stream()
                    .filter(g -> !Boolean.TRUE.equals(g.getIsArchived()))
                    .collect(Collectors.toList());
        } else {
            // For non-admin: return public groups, private groups (so user can see & request access), helpdesk, and user's direct messages
            visibleGroups = groupRepository.findAll().stream()
                    .filter(g -> !Boolean.TRUE.equals(g.getIsArchived()))
                    .filter(g -> g.getType() != GroupType.DIRECT ||
                            (user != null && g.getMembers().stream().anyMatch(m -> m.getUser() != null && m.getUser().getId().equals(user.getId()))))
                    .collect(Collectors.toList());
        }

        return visibleGroups.stream()
                .map(g -> enrichGroupResponse(g, user))
                .sorted(Comparator.comparing(
                        (GroupResponse gr) -> gr.getLastMessageAt() != null ? gr.getLastMessageAt() : (gr.getCreatedAt() != null ? gr.getCreatedAt() : ""),
                        Comparator.reverseOrder()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public GroupResponse getGroupById(String groupId) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));
        return GroupResponse.fromEntity(group);
    }

    @Transactional
    public GroupResponse createGroup(CreateGroupRequest request, User adminActor) {
        String cleanName = request.getName().trim().toLowerCase().replaceAll("[#\\s]", "-");

        Group group = Group.builder()
                .name(cleanName)
                .description(request.getDescription())
                .type(request.getType())
                .topic(request.getTopic())
                .createdBy(adminActor)
                .isArchived(false)
                .isAdminHelpdesk(false)
                .build();

        Group savedGroup = groupRepository.save(group);

        Set<String> memberIdsToAdd = new HashSet<>();
        if (request.getMemberIds() != null) {
            memberIdsToAdd.addAll(request.getMemberIds());
        }
        memberIdsToAdd.add(adminActor.getId()); // Creator is always a member

        Set<String> adminIds = new HashSet<>();
        if (request.getAdminIds() != null) {
            adminIds.addAll(request.getAdminIds());
        }
        adminIds.add(adminActor.getId()); // Creator is group admin

        for (String memberId : memberIdsToAdd) {
            userRepository.findById(memberId).ifPresent(user -> {
                GroupMember member = GroupMember.builder()
                        .id(new GroupMember.GroupMemberId(savedGroup.getId(), user.getId()))
                        .group(savedGroup)
                        .user(user)
                        .isGroupAdmin(adminIds.contains(memberId))
                        .joinedAt(LocalDateTime.now())
                        .build();
                GroupMember savedMember = groupMemberRepository.save(member);
                savedGroup.getMembers().add(savedMember);
            });
        }

        // Post welcome announcement
        String creatorRole = roleLabel(adminActor);
        String welcomeText = String.format("🎉 %s Group #%s created by %s %s. %s",
                request.getType().getValue().toUpperCase(),
                cleanName,
                creatorRole,
                adminActor.getName(),
                request.getType() == GroupType.PRIVATE
                        ? "Access restricted: users must be permitted by " + creatorRole + " or Admin."
                        : "Public channel: open for all users to join.");

        Message welcomeMsg = Message.builder()
                .group(savedGroup)
                .sender(adminActor)
                .content(welcomeText)
                .isSystem(true)
                .build();
        Message savedWelcome = messageRepository.save(welcomeMsg);

        auditLogService.log(adminActor, "CREATED_GROUP",
                String.format("#%s (%s Group created by %s with %d initial members)",
                        cleanName, request.getType().getValue().toUpperCase(), creatorRole, memberIdsToAdd.size()));

        GroupResponse response = GroupResponse.fromEntity(savedGroup);
        if (savedWelcome.getCreatedAt() != null) {
            response.setLastMessageAt(savedWelcome.getCreatedAt().format(ISO_FORMATTER));
        }
        response.setLastMessagePreview(savedWelcome.getContent());
        response.setLastMessageId(savedWelcome.getId());
        response.setLastMessageSenderId(adminActor.getId());
        response.setLastMessageSenderName(adminActor.getName());
        response.setLastMessageIsSystem(true);
        messagingTemplate.convertAndSend("/topic/groups", response);
        return response;
    }

    @Transactional
    public void deleteGroup(String groupId, User adminActor) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        if (Boolean.TRUE.equals(group.getIsAdminHelpdesk())) {
            throw new IllegalStateException("The Admin Helpdesk channel cannot be deleted.");
        }

        messageRepository.deleteByGroupId(groupId);
        groupRepository.delete(group);

        auditLogService.log(adminActor, "DELETED_GROUP",
                "#" + group.getName() + " was deleted by " + roleLabel(adminActor) + " " + adminActor.getName());
        messagingTemplate.convertAndSend("/topic/groups.deleted", groupId);
    }

    @Transactional
    public GroupResponse joinPublicGroup(String groupId, User user) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        if (group.getType() != GroupType.PUBLIC) {
            throw new IllegalStateException("Only public groups can be joined directly. Private groups require Admin approval.");
        }

        if (!groupMemberRepository.existsByGroupIdAndUserId(groupId, user.getId())) {
            GroupMember member = GroupMember.builder()
                    .id(new GroupMember.GroupMemberId(groupId, user.getId()))
                    .group(group)
                    .user(user)
                    .isGroupAdmin(false)
                    .joinedAt(LocalDateTime.now())
                    .build();
            groupMemberRepository.save(member);

            // Announce join
            Message joinMessage = Message.builder()
                    .group(group)
                    .sender(user)
                    .content("👋 " + user.getName() + " has joined the channel.")
                    .isSystem(true)
                    .build();
            messageRepository.save(joinMessage);
        }

        return GroupResponse.fromEntity(groupRepository.findById(groupId).orElse(group));
    }

    @Transactional
    public void leaveGroup(String groupId, User user) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        if (Boolean.TRUE.equals(group.getIsAdminHelpdesk())) {
            throw new IllegalStateException("You cannot leave the Organization Admin channel.");
        }

        groupMemberRepository.deleteByGroupIdAndUserId(groupId, user.getId());

        Message leaveMessage = Message.builder()
                .group(group)
                .sender(user)
                .content("🚪 " + user.getName() + " left the channel.")
                .isSystem(true)
                .build();
        messageRepository.save(leaveMessage);
    }

    @Transactional
    public GroupResponse addMemberToPrivateGroup(String groupId, String targetUserId, User adminActor) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user not found: " + targetUserId));

        if (!groupMemberRepository.existsByGroupIdAndUserId(groupId, targetUserId)) {
            GroupMember member = GroupMember.builder()
                    .id(new GroupMember.GroupMemberId(groupId, targetUserId))
                    .group(group)
                    .user(targetUser)
                    .isGroupAdmin(false)
                    .joinedAt(LocalDateTime.now())
                    .build();
            groupMemberRepository.save(member);

            Message permitMsg = Message.builder()
                    .group(group)
                    .sender(adminActor)
                    .content("🔓 " + roleLabel(adminActor) + " " + adminActor.getName() + " granted access to " + targetUser.getName() + ".")
                    .isSystem(true)
                    .build();
            messageRepository.save(permitMsg);

            auditLogService.log(adminActor, "ALLOW_PRIVATE_GROUP_ACCESS",
                    "Allowed " + targetUser.getName() + " to join private channel #" + group.getName());
        }

        return GroupResponse.fromEntity(groupRepository.findById(groupId).orElse(group));
    }

    @Transactional
    public void removeMemberFromGroup(String groupId, String targetUserId, User adminActor) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user not found: " + targetUserId));

        groupMemberRepository.deleteByGroupIdAndUserId(groupId, targetUserId);

        Message removalMsg = Message.builder()
                .group(group)
                .sender(adminActor)
                .content("⚠️ " + targetUser.getName() + " was removed from the channel by " + roleLabel(adminActor) + ".")
                .isSystem(true)
                .build();
        messageRepository.save(removalMsg);

        auditLogService.log(adminActor, "REMOVE_GROUP_MEMBER",
                "Removed " + targetUser.getName() + " from #" + group.getName());
    }

    @Transactional
    public GroupResponse updateGroup(String groupId, String topic, String description, User actor) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));
        if (topic != null) group.setTopic(topic);
        if (description != null) group.setDescription(description);
        Group saved = groupRepository.save(group);
        auditLogService.log(actor, "UPDATED_GROUP", "Updated settings for #" + saved.getName());
        return GroupResponse.fromEntity(saved);
    }

    @Transactional
    public GroupResponse toggleGroupAdmin(String groupId, String targetUserId, User actor) {
        Group group = groupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));
        GroupMember member = groupMemberRepository.findByGroupIdAndUserId(groupId, targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("User is not a member of this group"));

        boolean nextAdmin = !Boolean.TRUE.equals(member.getIsGroupAdmin());
        member.setIsGroupAdmin(nextAdmin);
        groupMemberRepository.save(member);

        String targetName = member.getUser() != null ? member.getUser().getName() : targetUserId;
        auditLogService.log(actor,
                nextAdmin ? "PROMOTED_GROUP_ADMIN" : "DEMOTED_GROUP_ADMIN",
                targetName + (nextAdmin ? " is now an admin of #" : " is no longer an admin of #") + group.getName());

        return GroupResponse.fromEntity(groupRepository.findById(groupId).orElse(group));
    }

    @Transactional
    public GroupResponse getOrCreateDirectGroup(String targetUserId, User currentUser) {
        if (currentUser.getId().equals(targetUserId)) {
            throw new IllegalArgumentException("Cannot create direct chat with yourself.");
        }

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Target user not found: " + targetUserId));

        Optional<Group> existing = groupRepository.findDirectGroupBetweenUsers(currentUser.getId(), targetUserId);
        if (existing.isPresent()) {
            return GroupResponse.fromEntity(existing.get());
        }

        Group directGroup = Group.builder()
                .name("dm-" + currentUser.getUsername() + "-" + targetUser.getUsername())
                .description("Direct 1-on-1 communication")
                .type(GroupType.DIRECT)
                .topic("Direct message conversation")
                .createdBy(currentUser)
                .directUser1(currentUser)
                .directUser2(targetUser)
                .build();

        Group saved = groupRepository.save(directGroup);

        GroupMember m1 = GroupMember.builder()
                .id(new GroupMember.GroupMemberId(saved.getId(), currentUser.getId()))
                .group(saved)
                .user(currentUser)
                .isGroupAdmin(false)
                .joinedAt(LocalDateTime.now())
                .build();
        GroupMember m2 = GroupMember.builder()
                .id(new GroupMember.GroupMemberId(saved.getId(), targetUser.getId()))
                .group(saved)
                .user(targetUser)
                .isGroupAdmin(false)
                .joinedAt(LocalDateTime.now())
                .build();
        GroupMember savedM1 = groupMemberRepository.save(m1);
        GroupMember savedM2 = groupMemberRepository.save(m2);

        saved.getMembers().add(savedM1);
        saved.getMembers().add(savedM2);

        return GroupResponse.fromEntity(saved);
    }
}
