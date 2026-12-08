package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class VerifyDeviceRequest {
    @NotBlank(message = "Login challenge token is required")
    private String challenge;

    private DeviceAuthType authType;

    @NotBlank(message = "Device credential ID is required")
    private String credentialId;

    private String authenticatorData;
    private String clientDataJSON;
    private String userHandle;

    @NotBlank(message = "Device signature proof is required")
    private String signature;
}
