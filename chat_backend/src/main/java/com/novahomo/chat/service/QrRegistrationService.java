package com.novahomo.chat.service;

import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.exception.BadRequestException;
import com.novahomo.chat.exception.ConflictException;
import com.novahomo.chat.exception.ForbiddenException;
import com.novahomo.chat.exception.ResourceNotFoundException;
import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.*;
import com.novahomo.chat.security.DeviceCryptoService;
import com.novahomo.chat.security.RateLimitService;
import com.novahomo.chat.util.CryptoTokenUtil;
import com.novahomo.chat.util.QrCodeGenerator;
import com.novahomo.chat.util.RequestIpResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class QrRegistrationService {

    private static final String PENDING_PASSWORD_PLACEHOLDER = "!PENDING_QR_SETUP!";
    private static final String DEFAULT_AVATAR_URL =
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

    private final AuthorizedEmployeeRepository authorizedEmployeeRepository;
    private final UserRepository userRepository;
    private final RegistrationTokenRepository registrationTokenRepository;
    private final EmployeeDeviceRepository employeeDeviceRepository;
    private final QrOnboardingRequestRepository qrOnboardingRequestRepository;
    private final DeviceResetRequestRepository deviceResetRequestRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final DeviceCryptoService deviceCryptoService;
    private final SecurityQuestionService securityQuestionService;
    private final PasswordEncoder passwordEncoder;
    private final QrCodeGenerator qrCodeGenerator;
    private final RequestIpResolver requestIpResolver;
    private final RateLimitService rateLimitService;
    private final AuditLogService auditLogService;

    @Value("${app.qr.registration-expiration-seconds:900}")
    private long registrationExpirationSeconds;

    @Transactional
    public GenerateRegistrationQrResponse generateRegistrationQr(
            GenerateRegistrationQrRequest request,
            HttpServletRequest httpRequest) {

        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("reg_qr:" + ip);

        String employeeId = request.getEmployeeId().trim();
        String name = normalizeSpaces(request.getName());
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String designation = normalizeSpaces(request.getDesignation());
        String department = StringUtils.hasText(request.getDepartment())
                ? normalizeSpaces(request.getDepartment())
                : "General";
        UserRole requestedRole = resolveSelfRegistrationRole(request.getRole());

        Optional<AuthorizedEmployee> authorizedById = authorizedEmployeeRepository.findByEmployeeIdIgnoreCase(employeeId);
        if (authorizedById.isPresent() && !authorizedById.get().isActive()) {
            throw new BadRequestException("This Employee ID has been deactivated. Please contact the administrator.");
        }
        Optional<AuthorizedEmployee> authorizedByEmail = authorizedEmployeeRepository.findByEmailIgnoreCase(email);
        if (authorizedByEmail.isPresent() && !authorizedByEmail.get().isActive()) {
            throw new BadRequestException("This email address has been deactivated. Please contact the administrator.");
        }

        Optional<User> existingById = userRepository.findByEmployeeIdIgnoreCase(employeeId);
        Optional<User> existingByEmail = userRepository.findByEmailIgnoreCase(email);

        if ((existingById.isPresent() && Boolean.TRUE.equals(existingById.get().getRegistrationCompleted()))
                || (existingByEmail.isPresent() && Boolean.TRUE.equals(existingByEmail.get().getRegistrationCompleted()))) {
            throw new ConflictException("This employee has already completed registration.");
        }

        if (existingByEmail.isPresent()
                && (existingById.isEmpty() || !existingById.get().getId().equals(existingByEmail.get().getId()))) {
            throw new ConflictException("An incomplete registration already exists for this email address with a different Employee ID.");
        }

        User user = existingById.map(draft -> {
                    draft.setName(name);
                    draft.setEmail(email);
                    draft.setTitle(designation);
                    draft.setDepartment(department);
                    draft.setRole(requestedRole);
                    draft.setStatus(UserStatus.PENDING);
                    return userRepository.save(draft);
                })
                .orElseGet(() -> userRepository.save(
                        User.builder()
                                .employeeId(employeeId)
                                .name(name)
                                .username(generateUniqueUsername(employeeId, email))
                                .email(email)
                                .password(PENDING_PASSWORD_PLACEHOLDER)
                                .avatar(DEFAULT_AVATAR_URL)
                                .role(requestedRole)
                                .status(UserStatus.PENDING)
                                .presence(UserPresence.OFFLINE)
                                .department(department)
                                .title(designation)
                                .shiftHours("09:00 AM - 05:30 PM")
                                .passwordChanged(true)
                                .registrationCompleted(false)
                                .build()
                ));

        registrationTokenRepository.invalidateUnusedByUserId(user.getId());
        securityQuestionService.ensureActiveQuestionsExist();

        String rawToken = CryptoTokenUtil.generateRandomToken(32);
        String tokenHash = CryptoTokenUtil.sha256Hex(rawToken);
        String regChallenge = CryptoTokenUtil.generateRandomToken(32);
        Instant expiresAt = Instant.now().plusSeconds(registrationExpirationSeconds);

        registrationTokenRepository.save(RegistrationToken.builder()
                .user(user)
                .tokenHash(tokenHash)
                .registrationChallenge(regChallenge)
                .expiresAt(expiresAt)
                .used(false)
                .build());

        String baseUrl = requestIpResolver.resolveBaseUrl(httpRequest);
        String registrationUrl = baseUrl + "/mobile-registration?token=" + rawToken;
        String qrImage = qrCodeGenerator.generateQrDataUri(registrationUrl);

        auditLogService.log(user, "REGISTRATION_QR_GENERATED",
                String.format("Generated one-time QR onboarding token for %s (%s)", user.getName(), user.getEmployeeId()));

        return GenerateRegistrationQrResponse.builder()
                .employeeId(user.getEmployeeId())
                .name(user.getName())
                .email(user.getEmail())
                .designation(user.getTitle())
                .department(user.getDepartment())
                .role(user.getRole().getValue())
                .registrationUrl(registrationUrl)
                .qrCodeImage(qrImage)
                .expiresAt(expiresAt)
                .expiresInSeconds(registrationExpirationSeconds)
                .build();
    }

    @Transactional(readOnly = true)
    public VerifyRegistrationTokenResponse verifyRegistrationToken(String token, HttpServletRequest httpRequest) {
        RegistrationToken regToken = loadValidRegistrationToken(token);
        User user = regToken.getUser();
        List<SecurityQuestionDto> questions = securityQuestionService.getActiveQuestions();

        return VerifyRegistrationTokenResponse.builder()
                .employeeId(user.getEmployeeId())
                .name(user.getName())
                .email(user.getEmail())
                .designation(user.getTitle())
                .department(user.getDepartment())
                .role(user.getRole().getValue())
                .expiresAt(regToken.getExpiresAt())
                .securityQuestions(questions)
                .webauthnOptions(buildWebAuthnOptions(user, regToken.getRegistrationChallenge(), httpRequest))
                .build();
    }

    @Transactional
    public CompleteRegistrationResponse completeRegistration(
            CompleteRegistrationRequest request,
            HttpServletRequest httpRequest) {

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Password and Confirm Password do not match.");
        }

        RegistrationToken regToken = loadValidRegistrationToken(request.getToken());
        User user = regToken.getUser();

        securityQuestionService.validateSingleSelection(request.getSecurityAnswers());

        DeviceCryptoService.RegisteredDeviceCredential verifiedDevice = deviceCryptoService.verifyRegistration(
                request.getDevice(),
                regToken.getRegistrationChallenge(),
                httpRequest
        );

        if (employeeDeviceRepository.existsByCredentialId(verifiedDevice.credentialId())) {
            throw new ConflictException("This mobile device credential is already registered to an account.");
        }

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setPasswordChanged(true);
        user.setStatus(UserStatus.PENDING);
        user.setRegistrationCompleted(true);
        userRepository.save(user);

        securityQuestionService.saveSingleSelectedAnswer(user, request.getSecurityAnswers());

        employeeDeviceRepository.save(EmployeeDevice.builder()
                .user(user)
                .credentialId(verifiedDevice.credentialId())
                .publicKey(verifiedDevice.encodedPublicKey())
                .authType(verifiedDevice.authType())
                .signCount(verifiedDevice.signCount())
                .deviceName(request.getDevice().getDeviceName().trim())
                .deviceType(request.getDevice().getDeviceType().trim())
                .userAgentSummary(truncateUserAgent(httpRequest))
                .active(true)
                .build());

        qrOnboardingRequestRepository.save(QrOnboardingRequest.builder()
                .user(user)
                .requestStatus(QrRequestStatus.PENDING)
                .build());

        regToken.setUsed(true);
        registrationTokenRepository.save(regToken);

        auditLogService.log(user, "REGISTRATION_COMPLETED",
                String.format("Completed mobile QR registration (%s) for %s (%s); awaiting admin approval",
                        verifiedDevice.authType(), user.getName(), user.getEmployeeId()));

        return CompleteRegistrationResponse.builder()
                .employeeId(user.getEmployeeId())
                .name(user.getName())
                .accountStatus(user.getStatus())
                .message("Your registration has been completed successfully. Your access request has been sent to the administrator. Please wait for approval.")
                .build();
    }

    @Transactional(readOnly = true)
    public DeviceRebindVerifyResponse verifyDeviceRebindToken(String token, HttpServletRequest httpRequest) {
        DeviceResetRequest resetRequest = loadValidDeviceResetToken(token);
        User user = resetRequest.getUser();

        List<SecurityQuestionDto> configured = securityQuestionService.getConfiguredQuestionsForUser(user.getId());
        boolean firstTimeBind = configured.isEmpty();
        List<SecurityQuestionDto> questions = firstTimeBind ? securityQuestionService.getActiveQuestions() : configured;

        return DeviceRebindVerifyResponse.builder()
                .employeeId(user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername())
                .name(user.getName())
                .email(user.getEmail())
                .designation(user.getTitle())
                .expiresAt(resetRequest.getResetTokenExpiresAt())
                .firstTimeBind(firstTimeBind)
                .securityQuestions(questions)
                .webauthnOptions(buildWebAuthnOptions(user, resetRequest.getRebindChallenge(), httpRequest))
                .build();
    }

    @Transactional
    public MessageResponse completeDeviceRebind(CompleteDeviceRebindRequest request, HttpServletRequest httpRequest) {
        DeviceResetRequest resetRequest = loadValidDeviceResetToken(request.getToken());
        User user = resetRequest.getUser();

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BadRequestException("Invalid account password.");
        }

        List<SecurityQuestionDto> configured = securityQuestionService.getConfiguredQuestionsForUser(user.getId());
        boolean firstTimeBind = configured.isEmpty();
        if (firstTimeBind) {
            securityQuestionService.saveSingleSelectedAnswer(user, request.getSecurityAnswers());
        } else if (!securityQuestionService.verifyConfiguredAnswers(user.getId(), request.getSecurityAnswers())) {
            throw new BadRequestException("Security question answer is incorrect.");
        }

        DeviceCryptoService.RegisteredDeviceCredential verifiedDevice = deviceCryptoService.verifyRegistration(
                request.getDevice(),
                resetRequest.getRebindChallenge(),
                httpRequest
        );

        if (employeeDeviceRepository.existsByCredentialId(verifiedDevice.credentialId())) {
            throw new ConflictException("This mobile device credential is already registered.");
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
                .credentialId(verifiedDevice.credentialId())
                .publicKey(verifiedDevice.encodedPublicKey())
                .authType(verifiedDevice.authType())
                .signCount(verifiedDevice.signCount())
                .deviceName(request.getDevice().getDeviceName().trim())
                .deviceType(request.getDevice().getDeviceType().trim())
                .userAgentSummary(truncateUserAgent(httpRequest))
                .active(true)
                .build());

        resetRequest.setResetUsed(true);
        deviceResetRequestRepository.save(resetRequest);

        user.setTokensInvalidBefore(now);
        userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(user.getId());

        auditLogService.log(user, "DEVICE_REBOUND",
                String.format("Completed mobile device binding (%s) for %s", verifiedDevice.authType(), user.getName()));

        return MessageResponse.builder()
                .message("Mobile device bound successfully. You may now log in via QR authentication using this device.")
                .build();
    }

    private RegistrationToken loadValidRegistrationToken(String rawToken) {
        if (!StringUtils.hasText(rawToken)) {
            throw new BadRequestException("Registration token is required.");
        }
        String tokenHash = CryptoTokenUtil.sha256Hex(rawToken.trim());
        RegistrationToken regToken = registrationTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid registration QR token."));

        if (regToken.isUsed()) {
            throw new BadRequestException("This registration QR code has already been used.");
        }
        if (regToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("This registration QR code has expired. Please generate a new one.");
        }
        if (Boolean.TRUE.equals(regToken.getUser().getRegistrationCompleted())) {
            throw new ConflictException("Employee registration has already been completed.");
        }
        return regToken;
    }

    private DeviceResetRequest loadValidDeviceResetToken(String rawToken) {
        if (!StringUtils.hasText(rawToken)) {
            throw new BadRequestException("Device re-registration token is required.");
        }
        String tokenHash = CryptoTokenUtil.sha256Hex(rawToken.trim());
        DeviceResetRequest resetRequest = deviceResetRequestRepository.findByResetTokenHash(tokenHash)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid device re-registration QR token."));

        if (resetRequest.getRequestStatus() != QrRequestStatus.APPROVED) {
            throw new ForbiddenException("Device reset request has not been approved by an administrator.");
        }
        if (resetRequest.isResetUsed()) {
            throw new BadRequestException("This device re-registration QR code has already been used.");
        }
        if (resetRequest.getResetTokenExpiresAt() == null || resetRequest.getResetTokenExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("This device re-registration QR code has expired. Please request a new reset.");
        }
        if (resetRequest.getUser().getStatus() != UserStatus.ACTIVE) {
            throw new ForbiddenException("Your account is not active.");
        }
        return resetRequest;
    }

    private WebAuthnRegistrationOptionsDto buildWebAuthnOptions(
            User user,
            String challenge,
            HttpServletRequest httpRequest) {
        String identifier = user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername();
        String userIdEncoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(identifier.getBytes(StandardCharsets.UTF_8));
        return WebAuthnRegistrationOptionsDto.builder()
                .rpId(deviceCryptoService.resolveRpId(httpRequest))
                .rpName(deviceCryptoService.getRpName())
                .challenge(challenge)
                .userId(userIdEncoded)
                .userName(user.getEmail())
                .userDisplayName(user.getName())
                .build();
    }

    private UserRole resolveSelfRegistrationRole(String rawRole) {
        if (StringUtils.hasText(rawRole) && "intern".equalsIgnoreCase(rawRole.trim())) {
            return UserRole.INTERN;
        }
        return UserRole.EMPLOYEE;
    }

    private String generateUniqueUsername(String employeeId, String email) {
        String base = email.contains("@") ? email.substring(0, email.indexOf('@')) : employeeId;
        String sanitized = base.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
        if (sanitized.isBlank()) {
            sanitized = employeeId.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9._-]", "");
        }
        if (sanitized.isBlank()) {
            sanitized = "emp";
        }
        String candidate = sanitized;
        int suffix = 1;
        while (userRepository.existsByUsernameIgnoreCase(candidate)) {
            candidate = sanitized + suffix++;
        }
        return candidate;
    }

    private String normalizeSpaces(String input) {
        return input == null ? "" : input.trim().replaceAll("\\s+", " ");
    }

    private String truncateUserAgent(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String ua = request.getHeader("User-Agent");
        if (!StringUtils.hasText(ua)) {
            return null;
        }
        return ua.length() > 250 ? ua.substring(0, 250) : ua;
    }
}
