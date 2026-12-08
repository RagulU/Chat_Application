package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.DeviceAuthType;
import com.novahomo.chat.model.QrRequestStatus;
import com.novahomo.chat.model.UserRole;
import com.novahomo.chat.model.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QrOnboardingRequestDto {
    private Long requestId;
    private String userId;
    private String employeeId;
    private String employeeName;
    private String email;
    private String designation;
    private String department;
    private UserRole role;
    private Instant requestedAt;
    private Instant reviewedAt;
    private String reviewedByAdminName;
    private boolean deviceRegistered;
    private String deviceName;
    private String deviceType;
    private DeviceAuthType deviceAuthType;
    private EmployeeDeviceDto device;
    private UserStatus accountStatus;
    private QrRequestStatus requestStatus;
    private String rejectionReason;
    private int securityQuestionCount;
}
