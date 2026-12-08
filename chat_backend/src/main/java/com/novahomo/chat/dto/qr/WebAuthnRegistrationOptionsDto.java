package com.novahomo.chat.dto.qr;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebAuthnRegistrationOptionsDto {
    private String rpId;
    private String rpName;
    private String challenge;
    private String userId;
    private String userName;
    private String userDisplayName;
}
