package com.novahomo.chat.dto.qr;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UnauthorizedDeviceLoginRequestDto {
    @NotBlank(message = "Login challenge token is required")
    private String challenge;

    @NotBlank(message = "Account password is required to verify your identity")
    private String password;

    @Size(max = 500, message = "Reason cannot exceed 500 characters")
    private String reason;

    @NotNull(message = "New mobile device credential is required")
    @Valid
    private DeviceRegistrationPayload device;
}
