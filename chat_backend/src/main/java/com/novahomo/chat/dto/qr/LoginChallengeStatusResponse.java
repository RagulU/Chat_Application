package com.novahomo.chat.dto.qr;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginChallengeStatusResponse {
    private String status;
    private long remainingSeconds;
    private boolean deviceVerified;
    private boolean completed;
}
