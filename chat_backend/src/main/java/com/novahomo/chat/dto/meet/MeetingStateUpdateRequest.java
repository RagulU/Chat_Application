package com.novahomo.chat.dto.meet;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingStateUpdateRequest {
    private Boolean micMuted;
    private Boolean cameraOff;
    private Boolean screenSharing;
    private Boolean handRaised;
}
