package com.novahomo.chat.dto.qr;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeSecurityQuestionsViewDto {
    private List<SecurityQuestionDto> selectedQuestions;
    private List<SecurityQuestionDto> availableQuestions;
    private boolean deviceBound;
}
