package com.novahomo.chat.dto.response;

import com.novahomo.chat.model.LoginRecord;
import lombok.*;

import java.time.format.DateTimeFormatter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginRecordResponse {
    private String id;
    private String userId;
    private String date;
    private String loginTime;
    private String logoutTime;
    private Double hoursLogged;
    private String status;
    private String ipAddress;
    private String device;
    private String location;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;

    public static LoginRecordResponse fromEntity(LoginRecord record) {
        if (record == null) return null;
        return LoginRecordResponse.builder()
                .id(record.getId())
                .userId(record.getUser() != null ? record.getUser().getId() : null)
                .date(record.getDate() != null ? record.getDate().format(DATE_FORMATTER) : null)
                .loginTime(record.getLoginTime())
                .logoutTime(record.getLogoutTime())
                .hoursLogged(record.getHoursLogged() != null ? record.getHoursLogged() : 0.0)
                .status(record.getStatus())
                .ipAddress(record.getIpAddress())
                .device(record.getDevice())
                .location(record.getLocation())
                .build();
    }
}
