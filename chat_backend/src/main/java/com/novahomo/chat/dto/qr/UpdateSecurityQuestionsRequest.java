package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class UpdateSecurityQuestionsRequest {
    @NotBlank(message = "Current password is required")
    private String currentPassword;

    private DeviceAuthType authType;
    private String credentialId;
    private String challenge;
    private String signature;
    private String authenticatorData;
    private String clientDataJSON;
    private String userHandle;

    @NotEmpty(message = "Security question answer is required")
    @Size(min = 1, max = 1, message = "Exactly 1 security question must be configured")
    @Valid
    private List<SecurityAnswerItemDto> securityAnswers;
}
