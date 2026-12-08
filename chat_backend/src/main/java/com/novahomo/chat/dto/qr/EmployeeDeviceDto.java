package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeDeviceDto {
    private Long id;
    private String userId;
    private String employeeId;
    private String employeeName;
    private String deviceName;
    private String deviceType;
    private DeviceAuthType authType;
    private String credentialIdPreview;
    private String userAgentSummary;
    private Instant registeredAt;
    private boolean active;
    private Instant revokedAt;
}
