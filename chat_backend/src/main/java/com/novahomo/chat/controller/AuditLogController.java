package com.novahomo.chat.controller;

import com.novahomo.chat.dto.response.ApiResponse;
import com.novahomo.chat.dto.response.AuditLogResponse;
import com.novahomo.chat.model.UserRole;
import com.novahomo.chat.repository.AccessRequestRepository;
import com.novahomo.chat.repository.GroupRepository;
import com.novahomo.chat.repository.UserRepository;
import com.novahomo.chat.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AuditLogController {

    private final AuditLogService auditLogService;
    private final UserRepository userRepository;
    private final GroupRepository groupRepository;
    private final AccessRequestRepository requestRepository;

    @GetMapping("/audit")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<List<AuditLogResponse>>> getAuditLogs() {
        return ResponseEntity.ok(ApiResponse.ok(auditLogService.getAllLogs()));
    }

    @GetMapping("/analytics/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'TL')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getOverviewMetrics() {
        Map<String, Object> metrics = new HashMap<>();

        long totalUsers = userRepository.count();
        long employeesCount = userRepository.findByRole(UserRole.EMPLOYEE).size();
        long internsCount = userRepository.findByRole(UserRole.INTERN).size();
        long tlCount = userRepository.findByRole(UserRole.TL).size();
        long totalGroups = groupRepository.count();
        long pendingRequests = requestRepository.findAll().stream()
                .filter(r -> r.getStatus() != null && "pending".equalsIgnoreCase(r.getStatus().getValue()))
                .count();

        metrics.put("totalUsers", totalUsers);
        metrics.put("employeesCount", employeesCount);
        metrics.put("internsCount", internsCount);
        metrics.put("tlCount", tlCount);
        metrics.put("totalGroups", totalGroups);
        metrics.put("pendingRequests", pendingRequests);
        metrics.put("maxFileUploadAllowed", "1 GB (1024 MB)");

        return ResponseEntity.ok(ApiResponse.ok("Organization overview metrics", metrics));
    }
}
