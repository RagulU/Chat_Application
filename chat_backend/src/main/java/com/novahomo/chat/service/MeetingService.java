package com.novahomo.chat.service;

import com.novahomo.chat.config.MeetWebSocketHandler;
import com.novahomo.chat.dto.meet.*;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.exception.ForbiddenException;
import com.novahomo.chat.exception.ResourceNotFoundException;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class MeetingService {

    private static final String CODE_CHARS = "abcdefghijkmnpqrstuvwxyz";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final MeetingRoomRepository meetingRoomRepository;
    private final MeetingParticipantRepository participantRepository;
    private final MeetingMessageRepository messageRepository;
    private final MeetingSignalRepository signalRepository;
    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final MessageRepository chatMessageRepository;
    private final MeetWebSocketHandler meetWebSocketHandler;
    private final AuditLogService auditLogService;

    private boolean isAdminOrTL(User user) {
        return user != null && (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.TL);
    }

    private void ensureActiveUser(User user) {
        if (user == null || user.getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Active workspace account is required to use HT Meet.");
        }
    }

    private String generateUniqueMeetingCode() {
        for (int attempt = 0; attempt < 15; attempt++) {
            String candidate = "ht-" + randomLetters(3) + "-" + randomLetters(4);
            if (!meetingRoomRepository.existsByMeetingCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return "ht-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private String randomLetters(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }

    private MeetingRoomResponse toRoomResponse(MeetingRoom room) {
        List<MeetingParticipantResponse> participants = participantRepository
                .findByMeetingIdAndActiveTrueOrderByJoinedAtAsc(room.getId()).stream()
                .map(p -> MeetingParticipantResponse.fromEntity(p, room.getHost().getId()))
                .toList();

        List<MeetingMessageResponse> messages = messageRepository
                .findByMeetingIdOrderByCreatedAtAsc(room.getId()).stream()
                .map(MeetingMessageResponse::fromEntity)
                .toList();

        return MeetingRoomResponse.fromEntity(room, participants, messages);
    }

    private MeetingRoom loadMeetingByCode(String code) {
        if (!StringUtils.hasText(code)) {
            throw new BadRequestException("Meeting code is required.");
        }
        return meetingRoomRepository.findByMeetingCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResourceNotFoundException("HT Meet session not found: " + code));
    }

    private boolean isPublicChannel(Group group) {
        return group != null
                && group.getType() == GroupType.PUBLIC
                && !Boolean.TRUE.equals(group.getIsAdminHelpdesk());
    }

    private boolean canUserViewListedMeeting(MeetingRoom room, User user) {
        if (isAdminOrTL(user) || room.getHost().getId().equals(user.getId())) {
            return true;
        }
        if (!StringUtils.hasText(room.getGroupId())) {
            return true;
        }
        return groupRepository.findById(room.getGroupId())
                .map(group -> isPublicChannel(group)
                        || Boolean.TRUE.equals(group.getIsAdminHelpdesk())
                        || groupMemberRepository.existsByGroupIdAndUserId(group.getId(), user.getId()))
                .orElse(true);
    }

    private boolean canManageMeeting(MeetingRoom room, User actor) {
        return room.getHost().getId().equals(actor.getId()) || isAdminOrTL(actor);
    }

    private MeetingRoomResponse closeRoomPermanently(MeetingRoom room, User actor, String auditAction, String closeReason) {
        Instant now = Instant.now();
        room.setStatus("ENDED");
        room.setEndedAt(now);
        meetingRoomRepository.save(room);

        for (MeetingParticipant p : participantRepository.findByMeetingIdAndActiveTrueOrderByJoinedAtAsc(room.getId())) {
            p.setActive(false);
            p.setScreenSharing(false);
            p.setHandRaised(false);
            p.setLeftAt(now);
            participantRepository.save(p);
        }

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "MEETING_ENDED",
                "meetingCode", room.getMeetingCode(),
                "reason", closeReason != null ? closeReason : "CLOSED",
                "room", response
        ), null);

        auditLogService.log(actor, auditAction,
                String.format("Permanently closed HT Meet '%s' (%s)", room.getTitle(), room.getMeetingCode()));

        return response;
    }

    @Transactional
    public MeetingRoomResponse createMeeting(User host, CreateMeetingRequest req) {
        ensureActiveUser(host);

        String groupId = (req != null && StringUtils.hasText(req.getGroupId()))
                ? req.getGroupId().trim()
                : null;
        Group targetGroup = null;
        if (groupId != null) {
            targetGroup = groupRepository.findById(groupId)
                    .orElseThrow(() -> new ResourceNotFoundException("Channel not found: " + groupId));
            if (!isPublicChannel(targetGroup) && !isAdminOrTL(host)) {
                throw new ForbiddenException("ONLY_ADMIN_OR_TL",
                        "Only Admin and Team Leads can create or schedule meetings in private chats or Chat with Admin.");
            }
        } else if (!isAdminOrTL(host)) {
            throw new ForbiddenException("ONLY_ADMIN_OR_TL",
                    "Employees can create meetings inside public chats. In private chats and Chat with Admin, only Admin and Team Leads can create meetings.");
        }

        String code = generateUniqueMeetingCode();
        String title = (req != null && StringUtils.hasText(req.getTitle()))
                ? req.getTitle().trim()
                : "HT Meet Session";
        Instant scheduledFor = req != null ? req.getScheduledFor() : null;
        boolean createLinkOnly = req != null && Boolean.TRUE.equals(req.getCreateLinkOnly());
        boolean isScheduledOrLink = scheduledFor != null || createLinkOnly;

        if (scheduledFor != null && scheduledFor.isBefore(Instant.now().minusSeconds(300))) {
            throw new BadRequestException("Scheduled HT Meet date and time must be in the future.");
        }

        Integer durationMinutes = null;
        if (req != null && req.getDurationMinutes() != null) {
            durationMinutes = Math.max(5, Math.min(720, req.getDurationMinutes()));
        } else if (scheduledFor != null) {
            durationMinutes = 30;
        }

        Instant now = Instant.now();
        MeetingRoom room = meetingRoomRepository.save(MeetingRoom.builder()
                .meetingCode(code)
                .title(title)
                .host(host)
                .groupId(groupId)
                .status(isScheduledOrLink ? "SCHEDULED" : "LIVE")
                .locked(false)
                .scheduledFor(scheduledFor)
                .durationMinutes(durationMinutes)
                .startedAt(isScheduledOrLink ? null : now)
                .build());

        if (!isScheduledOrLink) {
            participantRepository.save(MeetingParticipant.builder()
                    .meeting(room)
                    .user(host)
                    .active(true)
                    .micMuted(req != null && Boolean.TRUE.equals(req.getMicMuted()))
                    .cameraOff(req != null && Boolean.TRUE.equals(req.getCameraOff()))
                    .screenSharing(false)
                    .handRaised(false)
                    .joinedAt(now)
                    .lastHeartbeatAt(now)
                    .build());
        }

        if (targetGroup != null) {
            boolean allowed = isAdminOrTL(host)
                    || targetGroup.getType() == GroupType.PUBLIC
                    || Boolean.TRUE.equals(targetGroup.getIsAdminHelpdesk())
                    || groupMemberRepository.existsByGroupIdAndUserId(targetGroup.getId(), host.getId());
            if (allowed) {
                String announcement;
                if (scheduledFor != null) {
                    String whenUtc = DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm 'UTC'")
                            .withZone(ZoneOffset.UTC)
                            .format(scheduledFor);
                    announcement = "📅 Scheduled **HT Meet**: \"" + title + "\" (Code: `" + code + "`, Time: `" + whenUtc + "`).";
                } else if (isScheduledOrLink) {
                    announcement = "🔗 Created **HT Meet Link**: \"" + title + "\" (Code: `" + code + "`). Host will open the room when ready.";
                } else {
                    announcement = "📹 Started **HT Meet**: \"" + title + "\" (Code: `" + code + "`). Click **HT Meet** in the header or channel bar to join.";
                }
                chatMessageRepository.save(Message.builder()
                        .group(targetGroup)
                        .sender(host)
                        .content(announcement)
                        .build());
            }
        }

        String auditAction = scheduledFor != null
                ? "HT_MEET_SCHEDULED"
                : (isScheduledOrLink ? "HT_MEET_LINK_CREATED" : "HT_MEET_STARTED");
        auditLogService.log(host, auditAction,
                String.format("%s HT Meet '%s' (%s)",
                        scheduledFor != null ? "Scheduled" : (isScheduledOrLink ? "Created link for" : "Started"),
                        title, code));

        return toRoomResponse(room);
    }

    @Transactional(readOnly = true)
    public List<MeetingRoomResponse> listMeetings(User user) {
        ensureActiveUser(user);
        List<MeetingRoom> activeOrScheduled = meetingRoomRepository.findByStatusInOrderByCreatedAtDesc(
                List.of("LIVE", "SCHEDULED")
        );
        return activeOrScheduled.stream()
                .filter(room -> canUserViewListedMeeting(room, user))
                .sorted(Comparator
                        .comparingInt((MeetingRoom r) -> "LIVE".equalsIgnoreCase(r.getStatus()) ? 0 : 1)
                        .thenComparing((MeetingRoom r) -> {
                            if ("LIVE".equalsIgnoreCase(r.getStatus())) {
                                Instant started = r.getStartedAt() != null ? r.getStartedAt() : r.getCreatedAt();
                                return -started.toEpochMilli();
                            }
                            return r.getScheduledFor() != null
                                    ? r.getScheduledFor().toEpochMilli()
                                    : Long.MAX_VALUE - r.getCreatedAt().toEpochMilli();
                        }))
                .map(this::toRoomResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public MeetingRoomResponse getMeeting(String code, User user) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);
        return toRoomResponse(room);
    }

    @Transactional
    public MeetingRoomResponse startMeeting(String code, User actor) {
        ensureActiveUser(actor);
        MeetingRoom room = loadMeetingByCode(code);
        if (!canManageMeeting(room, actor)) {
            throw new ForbiddenException("Only the HT Meet host, Admin, or Team Lead can start this session.");
        }
        if ("ENDED".equalsIgnoreCase(room.getStatus())) {
            throw new BadRequestException("This HT Meet session has already been permanently closed.");
        }
        if ("SCHEDULED".equalsIgnoreCase(room.getStatus())) {
            room.setStatus("LIVE");
            if (room.getStartedAt() == null) {
                room.setStartedAt(Instant.now());
            }
            meetingRoomRepository.save(room);
            auditLogService.log(actor, "HT_MEET_STARTED",
                    String.format("Started scheduled HT Meet '%s' (%s)", room.getTitle(), room.getMeetingCode()));
        }
        return toRoomResponse(room);
    }

    @Transactional
    public MeetingRoomResponse joinMeeting(String code, User user, MeetingJoinRequest req) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);

        if ("ENDED".equalsIgnoreCase(room.getStatus())) {
            throw new BadRequestException("This HT Meet session has been permanently closed.");
        }
        if ("SCHEDULED".equalsIgnoreCase(room.getStatus())) {
            if (canManageMeeting(room, user)) {
                room.setStatus("LIVE");
                if (room.getStartedAt() == null) {
                    room.setStartedAt(Instant.now());
                }
                meetingRoomRepository.save(room);
                auditLogService.log(user, "HT_MEET_STARTED",
                        String.format("Opened scheduled HT Meet '%s' (%s)", room.getTitle(), room.getMeetingCode()));
            } else {
                String msg = room.getScheduledFor() != null
                        ? "This HT Meet is scheduled for a future time and has not started yet. Wait for Admin or Team Lead to start it."
                        : "This HT Meet link is waiting for the Admin or Team Lead host to start the call.";
                throw new ForbiddenException("MEETING_NOT_STARTED", msg);
            }
        } else if (!"LIVE".equalsIgnoreCase(room.getStatus())) {
            throw new BadRequestException("This HT Meet session is not currently open.");
        }

        MeetingParticipant participant = participantRepository.findByMeetingIdAndUserId(room.getId(), user.getId())
                .orElse(null);

        if (room.isLocked() && !canManageMeeting(room, user) && (participant == null || !participant.isActive())) {
            throw new ForbiddenException("MEETING_LOCKED", "This HT Meet room is locked by the host.");
        }

        Instant now = Instant.now();
        boolean micMuted = req != null && Boolean.TRUE.equals(req.getMicMuted());
        boolean cameraOff = req != null && Boolean.TRUE.equals(req.getCameraOff());

        if (participant == null) {
            participant = MeetingParticipant.builder()
                    .meeting(room)
                    .user(user)
                    .active(true)
                    .micMuted(micMuted)
                    .cameraOff(cameraOff)
                    .screenSharing(false)
                    .handRaised(false)
                    .joinedAt(now)
                    .lastHeartbeatAt(now)
                    .build();
        } else {
            participant.setActive(true);
            participant.setMicMuted(micMuted);
            participant.setCameraOff(cameraOff);
            participant.setScreenSharing(false);
            participant.setHandRaised(false);
            participant.setLeftAt(null);
            participant.setJoinedAt(now);
            participant.setLastHeartbeatAt(now);
        }
        participantRepository.save(participant);

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "PARTICIPANT_JOINED",
                "meetingCode", room.getMeetingCode(),
                "userId", user.getId(),
                "room", response
        ), user.getId());

        return response;
    }

    @Transactional
    public MeetingRoomResponse leaveMeeting(String code, User user) {
        return leaveMeeting(code, user, false);
    }

    @Transactional
    public MeetingRoomResponse leaveMeeting(String code, User user, Boolean closePermanently) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);

        participantRepository.findByMeetingIdAndUserId(room.getId(), user.getId()).ifPresent(p -> {
            p.setActive(false);
            p.setScreenSharing(false);
            p.setHandRaised(false);
            p.setLeftAt(Instant.now());
            participantRepository.save(p);
        });

        List<MeetingParticipant> remainingActive = participantRepository
                .findByMeetingIdAndActiveTrueOrderByJoinedAtAsc(room.getId());

        boolean isHostLeaving = room.getHost().getId().equals(user.getId());
        if (isHostLeaving
                || (Boolean.TRUE.equals(closePermanently) && canManageMeeting(room, user))
                || ("LIVE".equalsIgnoreCase(room.getStatus()) && remainingActive.isEmpty())) {
            String auditAction = isHostLeaving
                    ? "HT_MEET_HOST_LEFT_CLOSED"
                    : (Boolean.TRUE.equals(closePermanently) ? "HT_MEET_ENDED" : "HT_MEET_AUTO_CLOSED");
            String reason = isHostLeaving
                    ? "HOST_LEFT"
                    : (Boolean.TRUE.equals(closePermanently) ? "HOST_OR_ADMIN_CLOSED" : "ROOM_EMPTY");
            return closeRoomPermanently(room, user, auditAction, reason);
        }

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "PARTICIPANT_LEFT",
                "meetingCode", room.getMeetingCode(),
                "userId", user.getId(),
                "room", response
        ), user.getId());

        return response;
    }

    @Transactional
    public MeetingRoomResponse updateParticipantState(
            String code,
            User user,
            MeetingStateUpdateRequest req) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);
        MeetingParticipant p = participantRepository.findByMeetingIdAndUserId(room.getId(), user.getId())
                .orElseThrow(() -> new BadRequestException("You are not currently in this meeting."));

        if (req.getMicMuted() != null) p.setMicMuted(req.getMicMuted());
        if (req.getCameraOff() != null) p.setCameraOff(req.getCameraOff());
        if (req.getScreenSharing() != null) p.setScreenSharing(req.getScreenSharing());
        if (req.getHandRaised() != null) p.setHandRaised(req.getHandRaised());
        p.setLastHeartbeatAt(Instant.now());
        participantRepository.save(p);

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "MEDIA_STATE",
                "meetingCode", room.getMeetingCode(),
                "userId", user.getId(),
                "room", response
        ), null);

        return response;
    }

    @Transactional
    public MeetingMessageResponse sendChatMessage(String code, User user, MeetingChatRequest req) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);
        if (!"LIVE".equalsIgnoreCase(room.getStatus())) {
            throw new BadRequestException("Cannot send chat messages after HT Meet has ended.");
        }

        MeetingMessage saved = messageRepository.save(MeetingMessage.builder()
                .meeting(room)
                .sender(user)
                .content(req.getContent().trim())
                .build());

        MeetingMessageResponse dto = MeetingMessageResponse.fromEntity(saved);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "CHAT_MESSAGE",
                "meetingCode", room.getMeetingCode(),
                "message", dto
        ), null);
        return dto;
    }

    @Transactional
    public MeetingSignalResponse sendSignal(String code, User fromUser, MeetingSignalRequest req) {
        ensureActiveUser(fromUser);
        MeetingRoom room = loadMeetingByCode(code);

        MeetingSignal saved = signalRepository.save(MeetingSignal.builder()
                .meetingCode(room.getMeetingCode())
                .fromUserId(fromUser.getId())
                .toUserId(req.getToUserId().trim())
                .signalType(req.getSignalType().trim().toUpperCase(Locale.ROOT))
                .payload(req.getPayload())
                .build());

        meetWebSocketHandler.sendToUser(room.getMeetingCode(), saved.getToUserId(), Map.of(
                "type", "WEBRTC_SIGNAL",
                "id", saved.getId(),
                "meetingCode", room.getMeetingCode(),
                "fromUserId", saved.getFromUserId(),
                "toUserId", saved.getToUserId(),
                "signalType", saved.getSignalType(),
                "payload", saved.getPayload()
        ));

        return MeetingSignalResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<MeetingSignalResponse> pollSignals(String code, User user, long sinceId) {
        ensureActiveUser(user);
        MeetingRoom room = loadMeetingByCode(code);
        return signalRepository
                .findByMeetingCodeIgnoreCaseAndToUserIdAndIdGreaterThanOrderByIdAsc(
                        room.getMeetingCode(), user.getId(), sinceId)
                .stream()
                .map(MeetingSignalResponse::fromEntity)
                .toList();
    }

    @Transactional
    public MeetingRoomResponse muteAllParticipants(String code, User actor) {
        ensureActiveUser(actor);
        MeetingRoom room = loadMeetingByCode(code);
        if (!canManageMeeting(room, actor)) {
            throw new ForbiddenException("Only the HT Meet host or Admin/TL can mute all participants.");
        }

        List<MeetingParticipant> activeList = participantRepository.findByMeetingIdAndActiveTrueOrderByJoinedAtAsc(room.getId());
        for (MeetingParticipant p : activeList) {
            if (!p.getUser().getId().equals(actor.getId())) {
                p.setMicMuted(true);
                participantRepository.save(p);
            }
        }

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "MUTE_ALL",
                "meetingCode", room.getMeetingCode(),
                "actorId", actor.getId(),
                "room", response
        ), null);
        return response;
    }

    @Transactional
    public MeetingRoomResponse toggleLock(String code, User actor, Boolean locked) {
        ensureActiveUser(actor);
        MeetingRoom room = loadMeetingByCode(code);
        if (!canManageMeeting(room, actor)) {
            throw new ForbiddenException("Only the HT Meet host or Admin/TL can lock or unlock this room.");
        }
        room.setLocked(locked != null ? locked : !room.isLocked());
        meetingRoomRepository.save(room);

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "LOCK_TOGGLED",
                "meetingCode", room.getMeetingCode(),
                "locked", room.isLocked(),
                "room", response
        ), null);
        return response;
    }

    @Transactional
    public MeetingRoomResponse kickParticipant(String code, String targetUserId, User actor) {
        ensureActiveUser(actor);
        MeetingRoom room = loadMeetingByCode(code);
        if (!canManageMeeting(room, actor)) {
            throw new ForbiddenException("Only the HT Meet host or Admin/TL can remove participants.");
        }

        participantRepository.findByMeetingIdAndUserId(room.getId(), targetUserId).ifPresent(p -> {
            p.setActive(false);
            p.setScreenSharing(false);
            p.setHandRaised(false);
            p.setLeftAt(Instant.now());
            participantRepository.save(p);
        });

        MeetingRoomResponse response = toRoomResponse(room);
        meetWebSocketHandler.sendToUser(room.getMeetingCode(), targetUserId, Map.of(
                "type", "PARTICIPANT_REMOVED",
                "meetingCode", room.getMeetingCode(),
                "targetUserId", targetUserId
        ));
        meetWebSocketHandler.broadcastToMeeting(room.getMeetingCode(), Map.of(
                "type", "PARTICIPANT_LEFT",
                "meetingCode", room.getMeetingCode(),
                "userId", targetUserId,
                "room", response
        ), targetUserId);
        return response;
    }

    @Transactional
    public MeetingRoomResponse endMeeting(String code, User actor) {
        ensureActiveUser(actor);
        MeetingRoom room = loadMeetingByCode(code);
        if (!canManageMeeting(room, actor)) {
            throw new ForbiddenException("Only the HT Meet host or Admin/TL can permanently close this meeting.");
        }
        return closeRoomPermanently(room, actor, "HT_MEET_ENDED", "HOST_OR_ADMIN_CLOSED");
    }
}
