package com.novahomo.chat.dto.qr;

import com.novahomo.chat.model.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompleteRegistrationResponse {
    private String employeeId;
    private String name;
    private UserStatus accountStatus;
    private String message;
}
