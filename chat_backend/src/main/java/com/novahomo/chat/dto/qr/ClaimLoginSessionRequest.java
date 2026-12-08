package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ClaimLoginSessionRequest {
    @NotBlank(message = "Session ID is required")
    private String sessionId;
}
