package com.novahomo.chat.service;

import com.novahomo.chat.dto.qr.AuthorizedEmployeeDto;
import com.novahomo.chat.dto.qr.DeviceResetRequestDto;
import com.novahomo.chat.dto.qr.EmployeeDeviceDto;
import com.novahomo.chat.model.AuthorizedEmployee;
import com.novahomo.chat.model.DeviceResetRequest;
import com.novahomo.chat.model.EmployeeDevice;
import com.novahomo.chat.model.User;
import org.springframework.stereotype.Component;

@Component
public class QrMapperHelper {

    public String maskCredentialId(String credentialId) {
        if (credentialId == null || credentialId.isBlank()) {
            return "";
        }
        if (credentialId.length() <= 14) {
            return credentialId;
        }
        return credentialId.substring(0, 8) + "..." + credentialId.substring(credentialId.length() - 6);
    }

    public EmployeeDeviceDto toDeviceDto(EmployeeDevice device) {
        if (device == null) return null;
        User user = device.getUser();
        return EmployeeDeviceDto.builder()
                .id(device.getId())
                .userId(user != null ? user.getId() : null)
                .employeeId(user != null ? (user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername()) : null)
                .employeeName(user != null ? user.getName() : null)
                .deviceName(device.getDeviceName())
                .deviceType(device.getDeviceType())
                .authType(device.getAuthType())
                .credentialIdPreview(maskCredentialId(device.getCredentialId()))
                .userAgentSummary(device.getUserAgentSummary())
                .registeredAt(device.getRegisteredAt())
                .active(device.isActive())
                .revokedAt(device.getRevokedAt())
                .build();
    }

    public DeviceResetRequestDto toDeviceResetDto(
            DeviceResetRequest req,
            String rebindUrl,
            String rebindQrImage) {
        User user = req.getUser();
        return DeviceResetRequestDto.builder()
                .id(req.getId())
                .userId(user.getId())
                .employeeId(user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername())
                .employeeName(user.getName())
                .email(user.getEmail())
                .reason(req.getReason())
                .requestStatus(req.getRequestStatus())
                .requestedAt(req.getRequestedAt())
                .reviewedAt(req.getReviewedAt())
                .reviewedByAdminName(req.getReviewedBy() != null ? req.getReviewedBy().getName() : null)
                .reviewNotes(req.getReviewNotes())
                .rebindUrl(rebindUrl)
                .rebindQrImage(rebindQrImage)
                .resetTokenExpiresAt(req.getResetTokenExpiresAt())
                .resetUsed(req.isResetUsed())
                .build();
    }

    public AuthorizedEmployeeDto toAuthorizedEmployeeDto(AuthorizedEmployee entity) {
        return AuthorizedEmployeeDto.builder()
                .id(entity.getId())
                .employeeId(entity.getEmployeeId())
                .name(entity.getName())
                .email(entity.getEmail())
                .designation(entity.getDesignation())
                .department(entity.getDepartment())
                .active(entity.isActive())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}
