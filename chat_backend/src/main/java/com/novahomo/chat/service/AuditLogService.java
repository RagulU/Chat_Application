package com.novahomo.chat.service;

import com.novahomo.chat.dto.response.AuditLogResponse;
import com.novahomo.chat.model.AuditLog;
import com.novahomo.chat.model.User;
import com.novahomo.chat.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void log(User actor, String action, String target) {
        AuditLog log = AuditLog.builder()
                .actor(actor)
                .action(action)
                .target(target)
                .timestamp(LocalDateTime.now())
                .build();
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getAllLogs() {
        return auditLogRepository.findAllByOrderByTimestampDesc().stream()
                .map(AuditLogResponse::fromEntity)
                .collect(Collectors.toList());
    }
}
