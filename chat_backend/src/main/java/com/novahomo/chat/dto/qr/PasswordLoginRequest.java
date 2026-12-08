package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PasswordLoginRequest {
    @NotBlank(message = "Login challenge is required")
    private String challenge;

    @NotBlank(message = "Device verification token is required")
    private String deviceVerificationToken;

    @NotBlank(message = "Password is required")
    private String password;
}
