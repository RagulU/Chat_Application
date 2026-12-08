package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class GenerateLoginQrRequest {
    @NotBlank(message = "Employee ID, Username, or Email is required")
    private String identifier;
}
