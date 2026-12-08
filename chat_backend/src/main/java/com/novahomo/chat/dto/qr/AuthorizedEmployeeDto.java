package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthorizedEmployeeDto {
    private Long id;
    private String employeeId;
    private String name;
    private String email;
    private String designation;
    private String department;
    private boolean active;
    private Instant createdAt;

    @Data
    public static class CreateRequest {
        @NotBlank(message = "Employee ID is required")
        @Size(max = 64)
        private String employeeId;

        @NotBlank(message = "Name is required")
        @Size(max = 150)
        private String name;

        @NotBlank(message = "Email is required")
        @Email
        @Size(max = 180)
        private String email;

        @NotBlank(message = "Designation is required")
        @Size(max = 120)
        private String designation;

        @Size(max = 120)
        private String department;
    }
}
