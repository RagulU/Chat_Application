package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserPresence;
import com.novahomo.chat.model.UserRole;
import com.novahomo.chat.model.UserStatus;
import lombok.*;

import java.time.format.DateTimeFormatter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private String id;
    private String employeeId;
    private String name;
    private String username;
    private String email;
    private String avatar;
    private UserRole role;
    private UserStatus status;
    private UserPresence presence;
    private String department;
    private String title;
    private String joinedAt;
    private String promotedAt;
    private String phone;
    private String lastLogin;
    private String shiftHours;
    private Boolean passwordChanged;
    private String passwordChangedAt;
    private String chatBackground;
    private Boolean registrationCompleted;
    private Boolean deviceBound;
    private String deviceName;
    private String deviceAuthType;
    private String rejectedReason;

    private static final DateTimeFormatter ISO_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    public static UserResponse fromEntity(User user) {
        return fromEntity(user, false, null, null);
    }

    public static UserResponse fromEntity(User user, boolean deviceBound, String deviceName, String deviceAuthType) {
        if (user == null) return null;
        return UserResponse.builder()
                .id(user.getId())
                .employeeId(user.getEmployeeId())
                .name(user.getName())
                .username(user.getUsername())
                .email(user.getEmail())
                .avatar(user.getAvatar())
                .role(user.getRole())
                .status(user.getStatus())
                .presence(user.getPresence())
                .department(user.getDepartment())
                .title(user.getTitle())
                .joinedAt(user.getJoinedAt() != null ? user.getJoinedAt().format(ISO_FORMATTER) : null)
                .promotedAt(user.getPromotedAt() != null ? user.getPromotedAt().format(ISO_FORMATTER) : null)
                .phone(user.getPhone())
                .lastLogin(user.getLastLogin())
                .shiftHours(user.getShiftHours())
                .passwordChanged(Boolean.TRUE.equals(user.getPasswordChanged()))
                .passwordChangedAt(user.getPasswordChangedAt() != null ? user.getPasswordChangedAt().format(ISO_FORMATTER) : null)
                .chatBackground(user.getChatBackground())
                .registrationCompleted(user.getRegistrationCompleted() == null || Boolean.TRUE.equals(user.getRegistrationCompleted()))
                .deviceBound(deviceBound)
                .deviceName(deviceName)
                .deviceAuthType(deviceAuthType)
                .rejectedReason(user.getRejectedReason())
                .build();
    }
}
