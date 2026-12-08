package com.novahomo.chat.dto.meet;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MeetingChatRequest {
    @NotBlank(message = "Message content is required")
    @Size(max = 2000, message = "Message too long")
    private String content;
}
