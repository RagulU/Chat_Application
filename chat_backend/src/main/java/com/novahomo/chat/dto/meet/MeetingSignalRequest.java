package com.novahomo.chat.dto.meet;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingSignalRequest {
    @NotBlank(message = "Recipient user ID is required")
    private String toUserId;

    @NotBlank(message = "Signal type is required")
    private String signalType; // OFFER | ANSWER | ICE

    @NotBlank(message = "Signal payload is required")
    private String payload;
}
