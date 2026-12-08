package com.novahomo.chat.dto.request;

import com.novahomo.chat.model.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateUserRequest {

    @NotBlank(message = "Name is required")
    private String name;

    private String employeeId;

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "Email is required")
    @Email(message = "Must be a valid email address")
    private String email;

    private String password;

    private String department;

    @NotNull(message = "Role must be specified (intern, employee, or tl)")
    private UserRole role; // 'intern' | 'employee' | 'tl'

    private String title;

    private String shiftHours;

    private String phone;

    private String avatar;
}
