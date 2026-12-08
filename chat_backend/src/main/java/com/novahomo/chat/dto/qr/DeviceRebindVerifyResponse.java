package com.novahomo.chat.dto.qr;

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
public class DeviceRebindVerifyResponse {
    private String employeeId;
    private String name;
    private String email;
    private String designation;
    private Instant expiresAt;
    private boolean firstTimeBind;
    private List<SecurityQuestionDto> securityQuestions;
    private WebAuthnRegistrationOptionsDto webauthnOptions;
}
