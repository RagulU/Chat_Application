package com.novahomo.chat.dto.meet;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingJoinRequest {
    private Boolean micMuted;
    private Boolean cameraOff;
}
