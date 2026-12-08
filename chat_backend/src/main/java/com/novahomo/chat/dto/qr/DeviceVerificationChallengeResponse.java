package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceVerificationChallengeResponse {
    private DeviceAuthType authType;
    private String credentialId;
    private String rpId;
    private String challenge;
}
