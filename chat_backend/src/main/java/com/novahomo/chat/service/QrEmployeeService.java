package com.novahomo.chat.service;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.exception.ConflictException;
import com.novahomo.chat.exception.ResourceNotFoundException;
import com.novahomo.chat.model.DeviceResetRequest;
import com.novahomo.chat.model.EmployeeDevice;
import com.novahomo.chat.model.QrRequestStatus;
import com.novahomo.chat.model.User;
import com.novahomo.chat.repository.DeviceResetRequestRepository;
import com.novahomo.chat.repository.EmployeeDeviceRepository;
import com.novahomo.chat.repository.UserRepository;
import com.novahomo.chat.security.DeviceChallengeStore;
import com.novahomo.chat.security.DeviceCryptoService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class QrEmployeeService {

    private final UserRepository userRepository;
    private final EmployeeDeviceRepository employeeDeviceRepository;
    private final DeviceResetRequestRepository deviceResetRequestRepository;
    private final DeviceCryptoService deviceCryptoService;
    private final DeviceChallengeStore deviceChallengeStore;
    private final SecurityQuestionService securityQuestionService;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final QrMapperHelper qrMapperHelper;
    private final QrAdminService qrAdminService;

    @Transactional(readOnly = true)
    public EmployeeSecurityQuestionsViewDto getSecurityQuestions(String userId) {
        List<SecurityQuestionDto> selected = securityQuestionService.getConfiguredQuestionsForUser(userId);
        List<SecurityQuestionDto> available = securityQuestionService.getActiveQuestions();
        boolean deviceBound = employeeDeviceRepository.existsByUserIdAndActiveTrue(userId);
        return EmployeeSecurityQuestionsViewDto.builder()
                .selectedQuestions(selected)
                .availableQuestions(available)
                .deviceBound(deviceBound)
                .build();
    }

    @Transactional(readOnly = true)
    public DeviceVerificationChallengeResponse issueDeviceVerificationChallenge(
            String userId,
            HttpServletRequest httpRequest) {
        EmployeeDevice device = employeeDeviceRepository.findByUserIdAndActiveTrue(userId)
                .orElseThrow(() -> new ResourceNotFoundException("No active registered mobile device found."));

        String challenge = deviceChallengeStore.issueChallenge(userId);
        return DeviceVerificationChallengeResponse.builder()
                .authType(device.getAuthType())
                .credentialId(device.getCredentialId())
                .rpId(deviceCryptoService.resolveRpId(httpRequest))
                .challenge(challenge)
                .build();
    }

    @Transactional
    public MessageResponse updateSecurityQuestions(
            String userId,
            UpdateSecurityQuestionsRequest request,
            HttpServletRequest httpRequest) {
        User user = loadUser(userId);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect.");
        }

        EmployeeDevice activeDevice = employeeDeviceRepository.findByUserIdAndActiveTrue(userId).orElse(null);
        if (activeDevice != null) {
            String expectedChallenge = deviceChallengeStore.consumeChallenge(userId, request.getChallenge());
            long updatedSignCount = deviceCryptoService.verifyAuthentication(
                    activeDevice,
                    request.getAuthType(),
                    request.getCredentialId(),
                    expectedChallenge,
                    request.getAuthenticatorData(),
                    request.getClientDataJSON(),
                    request.getUserHandle(),
                    request.getSignature(),
                    httpRequest
            );
            activeDevice.setSignCount(updatedSignCount);
            employeeDeviceRepository.save(activeDevice);
        }

        securityQuestionService.saveSingleSelectedAnswer(user, request.getSecurityAnswers());

        auditLogService.log(user, "SECURITY_QUESTIONS_UPDATED",
                "Updated security question for " + user.getName());

        return MessageResponse.builder()
                .message("Security question updated successfully.")
                .build();
    }

    @Transactional(readOnly = true)
    public EmployeeDeviceDto getActiveDevice(String userId) {
        return employeeDeviceRepository.findByUserIdAndActiveTrue(userId)
                .map(qrMapperHelper::toDeviceDto)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<DeviceResetRequestDto> getDeviceResetHistory(String userId) {
        return deviceResetRequestRepository.findByUserIdOrderByRequestedAtDesc(userId).stream()
                .map(req -> qrMapperHelper.toDeviceResetDto(req, null, null))
                .toList();
    }

    @Transactional
    public DeviceResetRequestDto requestDeviceReset(
            String userId,
            DeviceResetRequestCreateDto request) {
        User user = loadUser(userId);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password verification failed.");
        }
        if (deviceResetRequestRepository.existsByUserIdAndRequestStatus(userId, QrRequestStatus.PENDING)) {
            throw new ConflictException("You already have a pending device reset request awaiting administrator review.");
        }

        DeviceResetRequest created = deviceResetRequestRepository.save(DeviceResetRequest.builder()
                .user(user)
                .reason(request.getReason().trim())
                .requestStatus(QrRequestStatus.PENDING)
                .build());

        auditLogService.log(user, "DEVICE_RESET_REQUESTED",
                "Submitted device reset request #" + created.getId() + " for " + user.getName());

        return qrMapperHelper.toDeviceResetDto(created, null, null);
    }

    /** Allows an active user who has no bound mobile device yet to generate a one-time bind QR. */
    @Transactional
    public DeviceResetRequestDto initiateFirstTimeDeviceBindQr(String userId, HttpServletRequest httpRequest) {
        User user = loadUser(userId);
        if (employeeDeviceRepository.existsByUserIdAndActiveTrue(userId)) {
            throw new ConflictException("You already have an active bound mobile device. Submit a device reset request instead.");
        }
        DeviceResetRequest resetRequest = deviceResetRequestRepository.save(DeviceResetRequest.builder()
                .user(user)
                .reason("Initial mobile device binding for QR authentication")
                .requestStatus(QrRequestStatus.PENDING)
                .build());

        return qrAdminService.issueApprovedResetToken(
                resetRequest,
                user,
                user,
                "Self-initiated first-time mobile device binding",
                httpRequest
        );
    }

    private User loadUser(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
    }
}
