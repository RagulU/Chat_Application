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
public class GenerateLoginQrResponse {
    private String qrCodeImage;
    private String loginUrl;
    private String sessionId;
    private long expiresInSeconds;
    private Instant expiresAt;
}
