package com.novahomo.chat.dto.qr;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SecurityAnswerItemDto {
    @NotNull(message = "Question ID is required")
    private Long questionId;

    @NotBlank(message = "Security answer cannot be blank")
    @Size(max = 200, message = "Security answer is too long")
    private String answer;
}
