package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class GenerateRegistrationQrRequest {
    @NotBlank(message = "Employee ID is required")
    @Size(max = 64)
    private String employeeId;

    @NotBlank(message = "Employee Name is required")
    @Size(max = 150)
    private String name;

    @NotBlank(message = "Email address is required")
    @Email(message = "Please enter a valid email address")
    @Size(max = 180)
    private String email;

    @NotBlank(message = "Designation is required")
    @Size(max = 120)
    private String designation;

    @Size(max = 100)
    private String department;

    @Size(max = 32)
    private String role;
}
