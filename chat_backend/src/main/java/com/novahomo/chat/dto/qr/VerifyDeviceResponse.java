package com.novahomo.chat.dto.qr;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyDeviceResponse {
    private boolean deviceVerified;
    private String deviceVerificationToken;
    private String employeeId;
    private String employeeName;
    private List<SecurityQuestionDto> securityQuestions;
    private String message;
}
