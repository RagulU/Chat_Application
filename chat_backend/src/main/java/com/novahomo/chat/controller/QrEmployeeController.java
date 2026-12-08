package com.novahomo.chat.controller;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.model.User;
import com.novahomo.chat.service.QrEmployeeService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employee")
@RequiredArgsConstructor
public class QrEmployeeController {

    private final QrEmployeeService qrEmployeeService;

    @GetMapping("/security-questions")
    public ResponseEntity<EmployeeSecurityQuestionsViewDto> getSecurityQuestions(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(qrEmployeeService.getSecurityQuestions(currentUser.getId()));
    }

    @GetMapping("/device-challenge")
    public ResponseEntity<DeviceVerificationChallengeResponse> getDeviceChallenge(
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrEmployeeService.issueDeviceVerificationChallenge(currentUser.getId(), httpRequest));
    }

    @PutMapping("/security-questions")
    public ResponseEntity<MessageResponse> updateSecurityQuestions(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody UpdateSecurityQuestionsRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrEmployeeService.updateSecurityQuestions(currentUser.getId(), request, httpRequest));
    }

    @GetMapping("/device")
    public ResponseEntity<EmployeeDeviceDto> getActiveDevice(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(qrEmployeeService.getActiveDevice(currentUser.getId()));
    }

    @GetMapping("/device-resets")
    public ResponseEntity<List<DeviceResetRequestDto>> getDeviceResets(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(qrEmployeeService.getDeviceResetHistory(currentUser.getId()));
    }

    @PostMapping("/device-reset-request")
    public ResponseEntity<DeviceResetRequestDto> requestDeviceReset(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody DeviceResetRequestCreateDto request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(qrEmployeeService.requestDeviceReset(currentUser.getId(), request));
    }

    @PostMapping("/device-bind-qr")
    public ResponseEntity<DeviceResetRequestDto> initiateFirstTimeDeviceBind(
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(qrEmployeeService.initiateFirstTimeDeviceBindQr(currentUser.getId(), httpRequest));
    }
}
