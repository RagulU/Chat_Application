package com.novahomo.chat.dto.qr;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GenerateRegistrationQrResponse {
    private String employeeId;
    private String name;
    private String email;
    private String designation;
    private String department;
    private String role;
    private String registrationUrl;
    private String qrCodeImage;
    private Instant expiresAt;
    private long expiresInSeconds;
}
