package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class DeviceRegistrationPayload {
    @NotNull(message = "Device authentication type is required")
    private DeviceAuthType authType;

    @NotBlank(message = "Device credential ID is required")
    private String credentialId;

    @NotBlank(message = "Device name is required")
    private String deviceName;

    @NotBlank(message = "Device type is required")
    private String deviceType;

    private String attestationObject;
    private String clientDataJSON;
    private List<String> transports;

    private String publicKeySpki;
    private String registrationSignature;
    private String challenge;
}
