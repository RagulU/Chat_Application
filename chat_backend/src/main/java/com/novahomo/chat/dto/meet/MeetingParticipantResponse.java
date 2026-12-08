package com.novahomo.chat.dto.meet;

import com.novahomo.chat.model.MeetingParticipant;
import com.novahomo.chat.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingParticipantResponse {
    private String userId;
    private String employeeId;
    private String name;
    private String avatar;
    private String role;
    private String title;
    private boolean host;
    private boolean active;
    private boolean micMuted;
    private boolean cameraOff;
    private boolean screenSharing;
    private boolean handRaised;
    private Instant joinedAt;

    public static MeetingParticipantResponse fromEntity(MeetingParticipant p, String hostId) {
        User u = p.getUser();
        return MeetingParticipantResponse.builder()
                .userId(u.getId())
                .employeeId(u.getEmployeeId())
                .name(u.getName())
                .avatar(u.getAvatar())
                .role(u.getRole() != null ? u.getRole().getValue() : "employee")
                .title(u.getTitle())
                .host(u.getId().equals(hostId))
                .active(p.isActive())
                .micMuted(p.isMicMuted())
                .cameraOff(p.isCameraOff())
                .screenSharing(p.isScreenSharing())
                .handRaised(p.isHandRaised())
                .joinedAt(p.getJoinedAt())
                .build();
    }
}
