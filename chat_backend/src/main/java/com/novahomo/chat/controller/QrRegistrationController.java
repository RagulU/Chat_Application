package com.novahomo.chat.controller;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.service.QrRegistrationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/registration")
@RequiredArgsConstructor
public class QrRegistrationController {

    private final QrRegistrationService qrRegistrationService;

    @PostMapping("/generate-qr")
    public ResponseEntity<GenerateRegistrationQrResponse> generateQr(
            @Valid @RequestBody GenerateRegistrationQrRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrRegistrationService.generateRegistrationQr(request, httpRequest));
    }

    @GetMapping("/verify-token")
    public ResponseEntity<VerifyRegistrationTokenResponse> verifyToken(
            @RequestParam("token") String token,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrRegistrationService.verifyRegistrationToken(token, httpRequest));
    }

    @PostMapping("/complete")
    public ResponseEntity<CompleteRegistrationResponse> completeRegistration(
            @Valid @RequestBody CompleteRegistrationRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(qrRegistrationService.completeRegistration(request, httpRequest));
    }

    @GetMapping("/device-rebind/verify-token")
    public ResponseEntity<DeviceRebindVerifyResponse> verifyDeviceRebindToken(
            @RequestParam("token") String token,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrRegistrationService.verifyDeviceRebindToken(token, httpRequest));
    }

    @PostMapping("/device-rebind/complete")
    public ResponseEntity<MessageResponse> completeDeviceRebind(
            @Valid @RequestBody CompleteDeviceRebindRequest request,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(qrRegistrationService.completeDeviceRebind(request, httpRequest));
    }
}
