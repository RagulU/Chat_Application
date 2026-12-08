package com.novahomo.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "Username or corporate email is required")
    private String identifier;

    @NotBlank(message = "Password is required")
    private String password;
}
