package com.novahomo.chat.service;

import com.novahomo.chat.dto.request.AccessRequestDto;
import com.novahomo.chat.dto.response.AccessRequestResponse;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.AccessRequestRepository;
import com.novahomo.chat.repository.GroupMemberRepository;
import com.novahomo.chat.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccessRequestService {

    private final AccessRequestRepository requestRepository;
    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final AuditLogService auditLogService;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional(readOnly = true)
    public List<AccessRequestResponse> getAllRequests() {
        return requestRepository.findAllByOrderByRequestedAtDesc().stream()
                .map(AccessRequestResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public AccessRequestResponse submitRequest(AccessRequestDto dto, User user) {
        Group group = null;
        if (dto.getGroupId() != null && !dto.getGroupId().isBlank()) {
            group = groupRepository.findById(dto.getGroupId()).orElse(null);
        }

        AccessRequest request = AccessRequest.builder()
                .user(user)
                .group(group)
                .status(AccessRequestStatus.PENDING)
                .note(dto.getNote())
                .requestedAt(LocalDateTime.now())
                .build();

        AccessRequest saved = requestRepository.save(request);
        AccessRequestResponse response = AccessRequestResponse.fromEntity(saved);

        auditLogService.log(user, "SUBMIT_ACCESS_REQUEST",
                "User requested access to " + (group != null ? "#" + group.getName() : "Enterprise Workspace"));

        messagingTemplate.convertAndSend("/topic/admin.requests", response);
        return response;
    }

    @Transactional
    public AccessRequestResponse handleRequest(String requestId, boolean approved, User adminActor) {
        AccessRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Access request not found: " + requestId));

        AccessRequestStatus newStatus = approved ? AccessRequestStatus.APPROVED : AccessRequestStatus.REJECTED;
        request.setStatus(newStatus);
        AccessRequest updated = requestRepository.save(request);

        // If approved and targeted to a group, automatically enroll the user into the group
        if (approved && request.getGroup() != null && request.getUser() != null) {
            Group group = request.getGroup();
            User user = request.getUser();

            if (!groupMemberRepository.existsByGroupIdAndUserId(group.getId(), user.getId())) {
                GroupMember member = GroupMember.builder()
                        .id(new GroupMember.GroupMemberId(group.getId(), user.getId()))
                        .group(group)
                        .user(user)
                        .isGroupAdmin(false)
                        .joinedAt(LocalDateTime.now())
                        .build();
                groupMemberRepository.save(member);
            }
        }

        String actionName = approved ? "APPROVED_ACCESS_REQUEST" : "REJECTED_ACCESS_REQUEST";
        String actorLabel = adminActor != null && adminActor.getRole() == UserRole.TL ? "TL" : "Admin";
        auditLogService.log(adminActor, actionName,
                String.format("%s %s access request for %s",
                        actorLabel,
                        approved ? "approved" : "rejected",
                        request.getUser() != null ? request.getUser().getName() : "User"));

        AccessRequestResponse response = AccessRequestResponse.fromEntity(updated);
        messagingTemplate.convertAndSend("/topic/admin.requests.updated", response);
        return response;
    }
}
