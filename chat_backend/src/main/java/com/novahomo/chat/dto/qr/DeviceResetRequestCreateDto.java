package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DeviceResetRequestCreateDto {
    @NotBlank(message = "Current password is required to verify identity")
    private String currentPassword;

    @NotBlank(message = "Reason for device reset is required")
    @Size(min = 5, max = 500, message = "Reason must be between 5 and 500 characters")
    private String reason;
}
