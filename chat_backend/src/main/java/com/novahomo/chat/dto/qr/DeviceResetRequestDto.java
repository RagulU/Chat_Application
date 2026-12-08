package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.QrRequestStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceResetRequestDto {
    private Long id;
    private String userId;
    private String employeeId;
    private String employeeName;
    private String email;
    private String reason;
    private QrRequestStatus requestStatus;
    private Instant requestedAt;
    private Instant reviewedAt;
    private String reviewedByAdminName;
    private String reviewNotes;
    private String rebindUrl;
    private String rebindQrImage;
    private Instant resetTokenExpiresAt;
    private boolean resetUsed;
}
