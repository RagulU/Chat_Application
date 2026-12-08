package com.novahomo.chat.dto.qr;

import com.novahomo.chat.validation.StrongPassword;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CompleteRegistrationRequest {
    @NotBlank(message = "Registration token is required")
    private String token;

    @StrongPassword
    private String password;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;

    @NotEmpty(message = "Security answer is required")
    @Size(min = 1, max = 1, message = "Exactly 1 security question answer is required")
    @Valid
    private List<SecurityAnswerItemDto> securityAnswers;

    @NotNull(message = "Mobile device registration is required")
    @Valid
    private DeviceRegistrationPayload device;
}
