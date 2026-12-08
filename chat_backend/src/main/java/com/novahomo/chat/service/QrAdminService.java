package com.novahomo.chat.service;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.exception.ConflictException;
import com.novahomo.chat.exception.ResourceNotFoundException;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.*;
import com.novahomo.chat.util.CryptoTokenUtil;
import com.novahomo.chat.util.QrCodeGenerator;
import com.novahomo.chat.util.RequestIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class QrAdminService {

    private final UserRepository userRepository;
    private final QrOnboardingRequestRepository qrOnboardingRequestRepository;
    private final EmployeeDeviceRepository employeeDeviceRepository;
    private final EmployeeSecurityAnswerRepository employeeSecurityAnswerRepository;
    private final DeviceResetRequestRepository deviceResetRequestRepository;
    private final DeviceLoginRequestRepository deviceLoginRequestRepository;
    private final AuthorizedEmployeeRepository authorizedEmployeeRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final LoginChallengeRepository loginChallengeRepository;
    private final RequestIpResolver requestIpResolver;
    private final QrCodeGenerator qrCodeGenerator;
    private final AuditLogService auditLogService;
    private final UserService userService;
    private final QrMapperHelper qrMapperHelper;

    @Value("${app.qr.device-rebind-expiration-seconds:1800}")
    private long deviceRebindExpirationSeconds;

    @Transactional(readOnly = true)
    public List<QrOnboardingRequestDto> getPendingOnboardingRequests() {
        return qrOnboardingRequestRepository.findByRequestStatusWithUser(QrRequestStatus.PENDING).stream()
                .map(this::toOnboardingDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public QrOnboardingRequestDto getOnboardingRequestDetails(Long id) {
        QrOnboardingRequest req = qrOnboardingRequestRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("QR onboarding request not found: " + id));
        return toOnboardingDto(req);
    }

    @Transactional
    public MessageResponse approveOnboardingRequest(Long requestId, User adminUser, HttpServletRequest httpRequest) {
        QrOnboardingRequest req = qrOnboardingRequestRepository.findByIdWithDetails(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("QR onboarding request not found."));

        if (req.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("This access request has already been reviewed.");
        }

        Instant now = Instant.now();
        req.setRequestStatus(QrRequestStatus.APPROVED);
        req.setReviewedAt(now);
        req.setReviewedBy(adminUser);
        req.setRejectionReason(null);
        qrOnboardingRequestRepository.save(req);

        User user = req.getUser();
        user.setStatus(UserStatus.ACTIVE);
        user.setApprovedAt(now);
        user.setRejectedReason(null);
        user.setFailedLoginAttempts(0);
        user.setLockoutUntil(null);
        userRepository.save(user);

        userService.enrollUserInDefaultChannels(user);

        String empCode = user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername();
        auditLogService.log(adminUser, "QR_ACCESS_APPROVED",
                String.format("Approved QR registration for %s (%s)", user.getName(), empCode));

        return MessageResponse.builder()
                .message("Employee " + user.getName() + " (" + empCode + ") approved and enrolled into workspace.")
                .build();
    }

    @Transactional
    public MessageResponse rejectOnboardingRequest(
            Long requestId,
            RejectRequestDto rejectRequest,
            User adminUser,
            HttpServletRequest httpRequest) {
        QrOnboardingRequest req = qrOnboardingRequestRepository.findByIdWithDetails(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("QR onboarding request not found."));

        if (req.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("This access request has already been reviewed.");
        }

        Instant now = Instant.now();
        String reason = rejectRequest.getReason().trim();
        req.setRequestStatus(QrRequestStatus.REJECTED);
        req.setReviewedAt(now);
        req.setReviewedBy(adminUser);
        req.setRejectionReason(reason);
        qrOnboardingRequestRepository.save(req);

        User user = req.getUser();
        user.setStatus(UserStatus.REJECTED);
        user.setRejectedReason(reason);
        user.setTokensInvalidBefore(now);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId());
        loginChallengeRepository.invalidateUnusedByUserId(user.getId());

        String empCode = user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername();
        auditLogService.log(adminUser, "QR_ACCESS_REJECTED",
                String.format("Rejected QR registration for %s (%s): %s", user.getName(), empCode, reason));

        return MessageResponse.builder()
                .message("Employee " + user.getName() + " (" + empCode + ") registration rejected.")
                .build();
    }

    @Transactional(readOnly = true)
    public List<EmployeeDeviceDto> getAllDevices() {
        return employeeDeviceRepository.findAllByOrderByRegisteredAtDesc().stream()
                .map(qrMapperHelper::toDeviceDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DeviceResetRequestDto> getDeviceResetRequests() {
        return deviceResetRequestRepository.findAllWithDetails().stream()
                .map(req -> qrMapperHelper.toDeviceResetDto(req, null, null))
                .toList();
    }

    @Transactional
    public DeviceResetRequestDto approveDeviceReset(
            Long resetRequestId,
            String notes,
            User adminUser,
            HttpServletRequest httpRequest) {
        DeviceResetRequest resetRequest = deviceResetRequestRepository.findById(resetRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Device reset request not found."));

        if (resetRequest.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("Device reset request has already been reviewed.");
        }

        return issueApprovedResetToken(resetRequest, resetRequest.getUser(), adminUser, notes, httpRequest);
    }

    @Transactional
    public MessageResponse rejectDeviceReset(
            Long resetRequestId,
            String notes,
            User adminUser,
            HttpServletRequest httpRequest) {
        DeviceResetRequest resetRequest = deviceResetRequestRepository.findById(resetRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("Device reset request not found."));

        if (resetRequest.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("Device reset request has already been reviewed.");
        }

        resetRequest.setRequestStatus(QrRequestStatus.REJECTED);
        resetRequest.setReviewedAt(Instant.now());
        resetRequest.setReviewedBy(adminUser);
        resetRequest.setReviewNotes(StringUtils.hasText(notes) ? notes.trim() : "Rejected by administrator");
        deviceResetRequestRepository.save(resetRequest);

        auditLogService.log(adminUser, "DEVICE_RESET_REJECTED",
                "Rejected device reset request #" + resetRequest.getId() + " for " + resetRequest.getUser().getName());

        return MessageResponse.builder().message("Device reset request rejected.").build();
    }

    @Transactional
    public DeviceResetRequestDto initiateAdminDeviceReset(
            String userId,
            String notes,
            User adminUser,
            HttpServletRequest httpRequest) {
        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (Boolean.FALSE.equals(targetUser.getRegistrationCompleted()) || targetUser.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("Device reset QR can only be issued for active accounts.");
        }

        DeviceResetRequest resetRequest = deviceResetRequestRepository.save(DeviceResetRequest.builder()
                .user(targetUser)
                .reason(StringUtils.hasText(notes) ? notes.trim() : "Admin-initiated mobile device binding/replacement")
                .requestStatus(QrRequestStatus.PENDING)
                .build());

        return issueApprovedResetToken(resetRequest, targetUser, adminUser, notes, httpRequest);
    }

    @Transactional(readOnly = true)
    public List<DeviceLoginRequestDto> getDeviceLoginRequests() {
        return deviceLoginRequestRepository.findAllWithDetails().stream()
                .map(req -> {
                    User user = req.getUser();
                    return DeviceLoginRequestDto.builder()
                            .id(req.getId())
                            .userId(user.getId())
                            .employeeId(user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername())
                            .employeeName(user.getName())
                            .email(user.getEmail())
                            .designation(user.getTitle())
                            .deviceName(req.getDeviceName())
                            .deviceType(req.getDeviceType())
                            .authType(req.getAuthType())
                            .credentialIdPreview(qrMapperHelper.maskCredentialId(req.getCredentialId()))
                            .reason(req.getReason())
                            .requestStatus(req.getRequestStatus())
                            .requestedAt(req.getRequestedAt())
                            .reviewedAt(req.getReviewedAt())
                            .reviewedByAdminName(req.getReviewedBy() != null ? req.getReviewedBy().getName() : null)
                            .reviewNotes(req.getReviewNotes())
                            .build();
                })
                .toList();
    }

    @Transactional
    public MessageResponse approveDeviceLoginRequest(
            Long requestId,
            String notes,
            User adminUser,
            HttpServletRequest httpRequest) {
        DeviceLoginRequest req = deviceLoginRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Device login request not found."));

        if (req.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("This device login request has already been reviewed.");
        }

        User user = req.getUser();
        if (Boolean.FALSE.equals(user.getRegistrationCompleted()) || user.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("Device login requests can only be approved for active accounts.");
        }

        if (employeeDeviceRepository.existsByCredentialId(req.getCredentialId())) {
            throw new ConflictException("This mobile device credential is already active on an account.");
        }

        Instant now = Instant.now();
        for (EmployeeDevice oldDevice : employeeDeviceRepository.findByUserIdOrderByRegisteredAtDesc(user.getId())) {
            if (oldDevice.isActive()) {
                oldDevice.setActive(false);
                oldDevice.setRevokedAt(now);
                employeeDeviceRepository.save(oldDevice);
            }
        }

        employeeDeviceRepository.save(EmployeeDevice.builder()
                .user(user)
                .credentialId(req.getCredentialId())
                .publicKey(req.getPublicKey())
                .authType(req.getAuthType())
                .signCount(req.getSignCount())
                .deviceName(req.getDeviceName())
                .deviceType(req.getDeviceType())
                .userAgentSummary(req.getUserAgentSummary())
                .active(true)
                .build());

        req.setRequestStatus(QrRequestStatus.APPROVED);
        req.setReviewedAt(now);
        req.setReviewedBy(adminUser);
        req.setReviewNotes(StringUtils.hasText(notes) ? notes.trim() : "Approved mobile device for login");
        deviceLoginRequestRepository.save(req);

        user.setTokensInvalidBefore(now);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId());

        auditLogService.log(adminUser, "DEVICE_LOGIN_APPROVED",
                String.format("Approved new mobile device '%s' for %s", req.getDeviceName(), user.getName()));

        return MessageResponse.builder()
                .message("Mobile device " + req.getDeviceName() + " approved for " + user.getName() + ".")
                .build();
    }

    @Transactional
    public MessageResponse rejectDeviceLoginRequest(
            Long requestId,
            String notes,
            User adminUser,
            HttpServletRequest httpRequest) {
        DeviceLoginRequest req = deviceLoginRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Device login request not found."));

        if (req.getRequestStatus() != QrRequestStatus.PENDING) {
            throw new BadRequestException("This device login request has already been reviewed.");
        }

        req.setRequestStatus(QrRequestStatus.REJECTED);
        req.setReviewedAt(Instant.now());
        req.setReviewedBy(adminUser);
        req.setReviewNotes(StringUtils.hasText(notes) ? notes.trim() : "Unauthorized mobile login request rejected by administrator");
        deviceLoginRequestRepository.save(req);

        auditLogService.log(adminUser, "DEVICE_LOGIN_REJECTED",
                "Rejected device login request #" + req.getId() + " for " + req.getUser().getName());

        return MessageResponse.builder().message("Device login request rejected.").build();
    }

    @Transactional(readOnly = true)
    public List<AuthorizedEmployeeDto> getAuthorizedEmployees() {
        return authorizedEmployeeRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(qrMapperHelper::toAuthorizedEmployeeDto)
                .toList();
    }

    @Transactional
    public AuthorizedEmployeeDto createAuthorizedEmployee(
            AuthorizedEmployeeDto.CreateRequest request,
            User adminUser) {
        String empId = request.getEmployeeId().trim();
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (authorizedEmployeeRepository.existsByEmployeeIdIgnoreCase(empId)) {
            throw new ConflictException("Authorized employee ID already exists: " + empId);
        }
        if (authorizedEmployeeRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Authorized employee email already exists: " + email);
        }

        AuthorizedEmployee created = authorizedEmployeeRepository.save(AuthorizedEmployee.builder()
                .employeeId(empId)
                .name(request.getName().trim())
                .email(email)
                .designation(request.getDesignation().trim())
                .department(StringUtils.hasText(request.getDepartment()) ? request.getDepartment().trim() : null)
                .active(true)
                .build());

        auditLogService.log(adminUser, "ADD_AUTHORIZED_EMPLOYEE",
                String.format("Added HR directory entry %s (%s)", created.getName(), created.getEmployeeId()));
        return qrMapperHelper.toAuthorizedEmployeeDto(created);
    }

    public DeviceResetRequestDto issueApprovedResetToken(
            DeviceResetRequest resetRequest,
            User targetUser,
            User reviewer,
            String notes,
            HttpServletRequest httpRequest) {
        Instant now = Instant.now();

        for (EmployeeDevice device : employeeDeviceRepository.findByUserIdOrderByRegisteredAtDesc(targetUser.getId())) {
            if (device.isActive()) {
                device.setActive(false);
                device.setRevokedAt(now);
                employeeDeviceRepository.save(device);
            }
        }
        targetUser.setTokensInvalidBefore(now);
        userRepository.save(targetUser);
        refreshTokenRepository.revokeAllActiveByUserId(targetUser.getId());
        loginChallengeRepository.invalidateUnusedByUserId(targetUser.getId());

        String rawToken = CryptoTokenUtil.generateRandomToken(32);
        String rebindChallenge = CryptoTokenUtil.generateRandomToken(32);
        Instant expiresAt = now.plusSeconds(deviceRebindExpirationSeconds);

        resetRequest.setRequestStatus(QrRequestStatus.APPROVED);
        resetRequest.setReviewedAt(now);
        resetRequest.setReviewedBy(reviewer);
        resetRequest.setReviewNotes(StringUtils.hasText(notes) ? notes.trim() : "Approved for device re-registration");
        resetRequest.setResetTokenHash(CryptoTokenUtil.sha256Hex(rawToken));
        resetRequest.setRebindChallenge(rebindChallenge);
        resetRequest.setResetTokenExpiresAt(expiresAt);
        resetRequest.setResetUsed(false);
        deviceResetRequestRepository.save(resetRequest);

        String rebindUrl = requestIpResolver.resolveBaseUrl(httpRequest)
                + "/mobile-registration?mode=device-rebind&token=" + rawToken;
        String rebindQr = qrCodeGenerator.generateQrDataUri(rebindUrl);

        auditLogService.log(reviewer, "DEVICE_RESET_APPROVED",
                "Issued device binding/reset QR for " + targetUser.getName());

        return qrMapperHelper.toDeviceResetDto(resetRequest, rebindUrl, rebindQr);
    }

    private QrOnboardingRequestDto toOnboardingDto(QrOnboardingRequest req) {
        User user = req.getUser();
        EmployeeDevice device = employeeDeviceRepository.findByUserIdAndActiveTrue(user.getId())
                .orElseGet(() -> employeeDeviceRepository.findByUserIdOrderByRegisteredAtDesc(user.getId())
                        .stream().findFirst().orElse(null));
        int questionCount = employeeSecurityAnswerRepository.findByUserIdOrderByIdAsc(user.getId()).size();
        return QrOnboardingRequestDto.builder()
                .requestId(req.getId())
                .userId(user.getId())
                .employeeId(user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername())
                .employeeName(user.getName())
                .email(user.getEmail())
                .designation(user.getTitle())
                .department(user.getDepartment())
                .role(user.getRole())
                .requestedAt(req.getRequestedAt())
                .reviewedAt(req.getReviewedAt())
                .reviewedByAdminName(req.getReviewedBy() != null ? req.getReviewedBy().getName() : null)
                .deviceRegistered(device != null)
                .deviceName(device != null ? device.getDeviceName() : null)
                .deviceType(device != null ? device.getDeviceType() : null)
                .deviceAuthType(device != null ? device.getAuthType() : null)
                .device(qrMapperHelper.toDeviceDto(device))
                .accountStatus(user.getStatus())
                .requestStatus(req.getRequestStatus())
                .rejectionReason(req.getRejectionReason())
                .securityQuestionCount(questionCount)
                .build();
    }
}
