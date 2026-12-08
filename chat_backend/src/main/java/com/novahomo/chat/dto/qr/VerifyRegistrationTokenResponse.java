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
public class VerifyRegistrationTokenResponse {
    private String employeeId;
    private String name;
    private String email;
    private String designation;
    private String department;
    private String role;
    private Instant expiresAt;
    private List<SecurityQuestionDto> securityQuestions;
    private WebAuthnRegistrationOptionsDto webauthnOptions;
}
