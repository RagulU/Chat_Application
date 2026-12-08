package com.novahomo.chat.dto.qr;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class SecurityQuestionLoginRequest {
    @NotBlank(message = "Login challenge is required")
    private String challenge;

    @NotBlank(message = "Device verification token is required")
    private String deviceVerificationToken;

    @NotEmpty(message = "Security answer is required")
    @Size(min = 1, max = 3, message = "Security question answer is required")
    @Valid
    private List<SecurityAnswerItemDto> answers;
}
