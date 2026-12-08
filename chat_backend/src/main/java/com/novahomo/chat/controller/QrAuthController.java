package com.novahomo.chat.controller;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.dto.response.AuthResponse;
import com.novahomo.chat.service.QrAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class QrAuthController {

    private final QrAuthService qrAuthService;

    @PostMapping("/generate-login-qr")
    public ResponseEntity<GenerateLoginQrResponse> generateLoginQr(
            @Valid @RequestBody GenerateLoginQrRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.generateLoginQr(request, httpRequest));
    }

    @GetMapping("/login-challenge/init")
    public ResponseEntity<LoginChallengeInitResponse> initLoginChallenge(
            @RequestParam("challenge") String challenge,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.initLoginChallenge(challenge, httpRequest));
    }

    @GetMapping("/login-challenge/status")
    public ResponseEntity<LoginChallengeStatusResponse> getLoginChallengeStatus(
            @RequestParam("sessionId") String sessionId) {
        return ResponseEntity.ok(qrAuthService.getLoginChallengeStatus(sessionId));
    }

    @PostMapping("/login-challenge/claim")
    public ResponseEntity<AuthResponse> claimLoginSession(
            @Valid @RequestBody ClaimLoginSessionRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.claimLoginSession(request, httpRequest));
    }

    @PostMapping("/unauthorized-device-request")
    public ResponseEntity<DeviceLoginRequestStatusDto> submitUnauthorizedDeviceRequest(
            @Valid @RequestBody UnauthorizedDeviceLoginRequestDto request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(qrAuthService.submitUnauthorizedDeviceRequest(request, httpRequest));
    }

    @GetMapping("/unauthorized-device-request/status")
    public ResponseEntity<DeviceLoginRequestStatusDto> getUnauthorizedDeviceRequestStatus(
            @RequestParam("requestId") Long requestId,
            @RequestParam("challenge") String challenge) {
        return ResponseEntity.ok(qrAuthService.getUnauthorizedDeviceRequestStatus(requestId, challenge));
    }

    @PostMapping("/verify-device")
    public ResponseEntity<VerifyDeviceResponse> verifyDevice(
            @Valid @RequestBody VerifyDeviceRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.verifyDevice(request, httpRequest));
    }

    @PostMapping("/password-login")
    public ResponseEntity<AuthResponse> passwordLogin(
            @Valid @RequestBody PasswordLoginRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.passwordLogin(request, httpRequest));
    }

    @PostMapping("/security-question-login")
    public ResponseEntity<AuthResponse> securityQuestionLogin(
            @Valid @RequestBody SecurityQuestionLoginRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.securityQuestionLogin(request, httpRequest));
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<AuthResponse> refreshToken(
            @Valid @RequestBody RefreshTokenRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrAuthService.refreshToken(request, httpRequest));
    }
}
