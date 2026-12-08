package com.novahomo.chat.service;

import com.novahomo.chat.dto.qr.SecurityAnswerItemDto;
import com.novahomo.chat.dto.qr.SecurityQuestionDto;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.model.EmployeeSecurityAnswer;
import com.novahomo.chat.model.SecurityQuestion;
import com.novahomo.chat.model.User;
import com.novahomo.chat.repository.EmployeeSecurityAnswerRepository;
import com.novahomo.chat.repository.SecurityQuestionRepository;
import com.novahomo.chat.util.SecurityAnswerHashUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SecurityQuestionService {

    private final SecurityQuestionRepository securityQuestionRepository;
    private final EmployeeSecurityAnswerRepository employeeSecurityAnswerRepository;
    private final SecurityAnswerHashUtil securityAnswerHashUtil;

    public void ensureActiveQuestionsExist() {
        if (securityQuestionRepository.findByActiveTrueOrderByIdAsc().isEmpty()) {
            throw new IllegalStateException("At least 1 active security question must exist in database.");
        }
    }

    public List<SecurityQuestionDto> getActiveQuestions() {
        ensureActiveQuestionsExist();
        return securityQuestionRepository.findByActiveTrueOrderByIdAsc().stream()
                .map(q -> SecurityQuestionDto.builder()
                        .id(q.getId())
                        .questionText(q.getQuestionText())
                        .build())
                .toList();
    }

    public List<SecurityQuestionDto> getConfiguredQuestionsForUser(String userId) {
        return employeeSecurityAnswerRepository.findByUserIdOrderByIdAsc(userId).stream()
                .map(ans -> SecurityQuestionDto.builder()
                        .id(ans.getSecurityQuestion().getId())
                        .questionText(ans.getSecurityQuestion().getQuestionText())
                        .build())
                .toList();
    }

    public SecurityQuestion validateSingleSelection(List<SecurityAnswerItemDto> submittedAnswers) {
        if (submittedAnswers == null || submittedAnswers.size() != 1) {
            throw new BadRequestException("Please select and answer exactly 1 security question.");
        }
        SecurityAnswerItemDto item = submittedAnswers.get(0);
        if (item.getQuestionId() == null) {
            throw new BadRequestException("Please select a security question.");
        }
        if (!StringUtils.hasText(item.getAnswer())) {
            throw new BadRequestException("Security question answer must be provided.");
        }
        return securityQuestionRepository.findById(item.getQuestionId())
                .filter(SecurityQuestion::isActive)
                .orElseThrow(() -> new BadRequestException("Selected security question is invalid or inactive."));
    }

    public void saveSingleSelectedAnswer(User user, List<SecurityAnswerItemDto> submittedAnswers) {
        SecurityQuestion question = validateSingleSelection(submittedAnswers);
        String rawAnswer = submittedAnswers.get(0).getAnswer();

        employeeSecurityAnswerRepository.deleteByUserId(user.getId());
        employeeSecurityAnswerRepository.flush();

        String salt = securityAnswerHashUtil.generateSalt();
        String hash = securityAnswerHashUtil.hashAnswer(rawAnswer, salt);
        employeeSecurityAnswerRepository.save(EmployeeSecurityAnswer.builder()
                .user(user)
                .securityQuestion(question)
                .salt(salt)
                .answerHash(hash)
                .build());
    }

    public boolean verifyConfiguredAnswers(String userId, List<SecurityAnswerItemDto> submittedAnswers) {
        List<EmployeeSecurityAnswer> storedAnswers = employeeSecurityAnswerRepository.findByUserIdOrderByIdAsc(userId);
        if (storedAnswers.isEmpty()) {
            throw new BadRequestException("Security question is not configured for this account.");
        }
        if (submittedAnswers == null || submittedAnswers.size() != storedAnswers.size()) {
            return false;
        }

        Map<Long, EmployeeSecurityAnswer> byQuestionId = storedAnswers.stream()
                .collect(Collectors.toMap(a -> a.getSecurityQuestion().getId(), Function.identity()));

        Set<Long> seenIds = new HashSet<>();
        for (SecurityAnswerItemDto submitted : submittedAnswers) {
            if (submitted.getQuestionId() == null || !seenIds.add(submitted.getQuestionId())) {
                return false;
            }
            EmployeeSecurityAnswer stored = byQuestionId.get(submitted.getQuestionId());
            if (stored == null || !securityAnswerHashUtil.matches(
                    submitted.getAnswer(), stored.getSalt(), stored.getAnswerHash())) {
                return false;
            }
        }
        return true;
    }
}
