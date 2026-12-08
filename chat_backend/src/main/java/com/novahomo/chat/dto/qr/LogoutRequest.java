package com.novahomo.chat.dto.qr;

import lombok.Data;

@Data
public class LogoutRequest {
    private String refreshToken;
}
