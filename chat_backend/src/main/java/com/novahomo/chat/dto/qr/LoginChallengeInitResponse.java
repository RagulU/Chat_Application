package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginChallengeInitResponse {
    private String employeeId;
    private String name;
    private String designation;
    private DeviceAuthType authType;
    private String credentialId;
    private String rpId;
    private String rpName;
    private String userId;
    private String webauthnChallenge;
    private Instant expiresAt;
    private long remainingSeconds;
    private boolean deviceAlreadyVerified;
}
