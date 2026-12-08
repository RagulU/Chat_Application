package com.novahomo.chat.dto.qr;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CompleteDeviceRebindRequest {
    @NotBlank(message = "Re-registration token is required")
    private String token;

    @NotBlank(message = "Account password is required to verify identity")
    private String password;

    @NotEmpty(message = "Security answer is required")
    @Size(min = 1, max = 3, message = "Security question answer is required")
    @Valid
    private List<SecurityAnswerItemDto> securityAnswers;

    @NotNull(message = "New mobile device credential is required")
    @Valid
    private DeviceRegistrationPayload device;
}
