package com.novahomo.chat.dto.meet;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateMeetingRequest {
    private String title;
    private String groupId;
    private Boolean micMuted;
    private Boolean cameraOff;
    private Instant scheduledFor;
    private Integer durationMinutes;
    private Boolean createLinkOnly;
}
