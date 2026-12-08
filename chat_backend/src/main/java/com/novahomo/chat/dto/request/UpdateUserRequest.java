package com.novahomo.chat.dto.request;

import com.novahomo.chat.model.UserRole;
import com.novahomo.chat.model.UserStatus;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateUserRequest {

    private String name;
    private String employeeId;
    private String username;
    private String email;
    private String password;
    private String department;
    private UserRole role;
    private UserStatus status;
    private String title;
    private String shiftHours;
    private String phone;
    private String avatar;
}
