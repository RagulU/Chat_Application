package com.novahomo.chat.controller;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.QrAdminService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/qr-admin")
@PreAuthorize("hasAnyRole('ADMIN', 'TL')")
@RequiredArgsConstructor
public class QrAdminController {

    private final QrAdminService qrAdminService;

    @GetMapping("/requests/pending")
    public ResponseEntity<List<QrOnboardingRequestDto>> getPendingRequests() {
        return ResponseEntity.ok(qrAdminService.getPendingOnboardingRequests());
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<QrOnboardingRequestDto> getRequestDetails(@PathVariable("id") Long id) {
        return ResponseEntity.ok(qrAdminService.getOnboardingRequestDetails(id));
    }

    @PutMapping("/requests/{id}/approve")
    public ResponseEntity<MessageResponse> approveRequest(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAdminService.approveOnboardingRequest(id, adminUser, httpRequest));
    }

    @PutMapping("/requests/{id}/reject")
    public ResponseEntity<MessageResponse> rejectRequest(
            @PathVariable("id") Long id,
            @Valid @RequestBody RejectRequestDto request,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAdminService.rejectOnboardingRequest(id, request, adminUser, httpRequest));
    }

    @GetMapping("/devices")
    public ResponseEntity<List<EmployeeDeviceDto>> getDevices() {
        return ResponseEntity.ok(qrAdminService.getAllDevices());
    }

    @GetMapping("/device-resets")
    public ResponseEntity<List<DeviceResetRequestDto>> getDeviceResets() {
        return ResponseEntity.ok(qrAdminService.getDeviceResetRequests());
    }

    @PutMapping("/device-resets/{id}/approve")
    public ResponseEntity<DeviceResetRequestDto> approveDeviceReset(
            @PathVariable("id") Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(qrAdminService.approveDeviceReset(id, notes, adminUser, httpRequest));
    }

    @PutMapping("/device-resets/{id}/reject")
    public ResponseEntity<MessageResponse> rejectDeviceReset(
            @PathVariable("id") Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(qrAdminService.rejectDeviceReset(id, notes, adminUser, httpRequest));
    }

    @PostMapping("/users/{userId}/device-reset-qr")
    public ResponseEntity<DeviceResetRequestDto> initiateAdminDeviceReset(
            @PathVariable("userId") String userId,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(qrAdminService.initiateAdminDeviceReset(userId, notes, adminUser, httpRequest));
    }

    @GetMapping("/device-login-requests")
    public ResponseEntity<List<DeviceLoginRequestDto>> getDeviceLoginRequests() {
        return ResponseEntity.ok(qrAdminService.getDeviceLoginRequests());
    }

    @PutMapping("/device-login-requests/{id}/approve")
    public ResponseEntity<MessageResponse> approveDeviceLoginRequest(
            @PathVariable("id") Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(qrAdminService.approveDeviceLoginRequest(id, notes, adminUser, httpRequest));
    }

    @PutMapping("/device-login-requests/{id}/reject")
    public ResponseEntity<MessageResponse> rejectDeviceLoginRequest(
            @PathVariable("id") Long id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal User adminUser,
            HttpServletRequest httpRequest) {
        String notes = body != null ? body.get("notes") : null;
        return ResponseEntity.ok(qrAdminService.rejectDeviceLoginRequest(id, notes, adminUser, httpRequest));
    }

    @GetMapping("/authorized-employees")
    public ResponseEntity<List<AuthorizedEmployeeDto>> getAuthorizedEmployees() {
        return ResponseEntity.ok(qrAdminService.getAuthorizedEmployees());
    }

    @PostMapping("/authorized-employees")
    public ResponseEntity<AuthorizedEmployeeDto> createAuthorizedEmployee(
            @Valid @RequestBody AuthorizedEmployeeDto.CreateRequest request,
            @AuthenticationPrincipal User adminUser) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(qrAdminService.createAuthorizedEmployee(request, adminUser));
    }
}
