package com.novahomo.chat.dto.meet;

import com.novahomo.chat.model.MeetingRoom;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingRoomResponse {
    private String id;
    private String meetingCode;
    private String title;
    private String hostId;
    private String hostName;
    private String hostAvatar;
    private String groupId;
    private String status;
    private boolean locked;
    private Instant createdAt;
    private Instant scheduledFor;
    private Integer durationMinutes;
    private Instant startedAt;
    private Instant endedAt;
    private int activeParticipantCount;
    private List<MeetingParticipantResponse> participants;
    private List<MeetingMessageResponse> messages;

    public static MeetingRoomResponse fromEntity(
            MeetingRoom room,
            List<MeetingParticipantResponse> participants,
            List<MeetingMessageResponse> messages) {
        int activeCount = participants != null ? (int) participants.stream().filter(MeetingParticipantResponse::isActive).count() : 0;
        return MeetingRoomResponse.builder()
                .id(room.getId())
                .meetingCode(room.getMeetingCode())
                .title(room.getTitle())
                .hostId(room.getHost().getId())
                .hostName(room.getHost().getName())
                .hostAvatar(room.getHost().getAvatar())
                .groupId(room.getGroupId())
                .status(room.getStatus())
                .locked(room.isLocked())
                .createdAt(room.getCreatedAt())
                .scheduledFor(room.getScheduledFor())
                .durationMinutes(room.getDurationMinutes())
                .startedAt(room.getStartedAt())
                .endedAt(room.getEndedAt())
                .activeParticipantCount(activeCount)
                .participants(participants)
                .messages(messages)
                .build();
    }
}
