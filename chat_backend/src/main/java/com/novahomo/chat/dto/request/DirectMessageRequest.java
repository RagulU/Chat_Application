package com.novahomo.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DirectMessageRequest {

    @NotBlank(message = "Target user ID is required")
    private String targetUserId;
}
