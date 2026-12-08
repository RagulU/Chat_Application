package com.novahomo.chat.dto.request;

import com.novahomo.chat.model.UserRole;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PromoteUserRequest {

    @NotNull(message = "New role is required (employee, tl, or moderator)")
    private UserRole role;

    private String title;

    private String department;
}
