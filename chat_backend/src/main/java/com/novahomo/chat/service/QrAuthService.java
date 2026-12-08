package com.novahomo.chat.service;

import com.novahomo.chat.config.JwtTokenProvider;
import com.novahomo.chat.dto.qr.*;
import com.novahomo.chat.dto.response.AuthResponse;
import com.novahomo.chat.exception.*;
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
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;

@Service
@RequiredArgsConstructor
public class QrAuthService {

    private final UserRepository userRepository;
    private final EmployeeDeviceRepository employeeDeviceRepository;
    private final LoginChallengeRepository loginChallengeRepository;
    private final DeviceLoginRequestRepository deviceLoginRequestRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final DeviceCryptoService deviceCryptoService;
    private final SecurityQuestionService securityQuestionService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final QrCodeGenerator qrCodeGenerator;
    private final RequestIpResolver requestIpResolver;
    private final RateLimitService rateLimitService;
    private final AuditLogService auditLogService;
    private final UserService userService;

    @Value("${app.qr.login-expiration-seconds:60}")
    private long loginExpirationSeconds;

    @Value("${app.security.max-failed-attempts:5}")
    private int maxFailedAttempts;

    @Value("${app.security.lockout-minutes:15}")
    private long lockoutMinutes;

    @Transactional
    public GenerateLoginQrResponse generateLoginQr(
            GenerateLoginQrRequest request,
            HttpServletRequest httpRequest) {

        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("login_qr:" + ip);

        String identifier = request.getIdentifier().trim();
        User user = userRepository.findCompletedByIdentifier(identifier)
                .orElseThrow(() -> new BadRequestException(
                        "Unable to generate login QR. Verify your Employee ID, Username, or Email and ensure registration is complete."));

        validateUserStatusForLogin(user);
        checkLockout(user);

        employeeDeviceRepository.findByUserIdAndActiveTrue(user.getId())
                .orElseThrow(() -> new ForbiddenException("NO_ACTIVE_DEVICE",
                        "No active registered mobile device found. Please complete device binding or contact the administrator."));

        loginChallengeRepository.invalidateUnusedByUserId(user.getId());

        String rawChallenge = CryptoTokenUtil.generateRandomToken(32);
        String rawSessionId = CryptoTokenUtil.generateRandomToken(24);
        String webauthnChallenge = CryptoTokenUtil.generateRandomToken(32);
        Instant expiresAt = Instant.now().plusSeconds(loginExpirationSeconds);

        loginChallengeRepository.save(LoginChallenge.builder()
                .user(user)
                .challengeHash(CryptoTokenUtil.sha256Hex(rawChallenge))
                .sessionBindingHash(CryptoTokenUtil.sha256Hex(rawSessionId))
                .webauthnChallenge(webauthnChallenge)
                .deviceVerified(false)
                .expiresAt(expiresAt)
                .used(false)
                .build());

        String baseUrl = requestIpResolver.resolveBaseUrl(httpRequest);
        String loginUrl = baseUrl + "/mobile-authentication?challenge=" + rawChallenge;
        String qrImage = qrCodeGenerator.generateQrDataUri(loginUrl);

        auditLogService.log(user, "LOGIN_QR_GENERATED",
                "Generated 60-second one-time login QR challenge from IP " + ip);

        return GenerateLoginQrResponse.builder()
                .qrCodeImage(qrImage)
                .loginUrl(loginUrl)
                .sessionId(rawSessionId)
                .expiresInSeconds(loginExpirationSeconds)
                .expiresAt(expiresAt)
                .build();
    }

    @Transactional(readOnly = true)
    public LoginChallengeInitResponse initLoginChallenge(String challenge, HttpServletRequest httpRequest) {
        LoginChallenge loginChallenge = loadActiveChallenge(challenge);
        User user = loginChallenge.getUser();
        validateUserStatusForLogin(user);
        checkLockout(user);

        EmployeeDevice device = employeeDeviceRepository.findByUserIdAndActiveTrue(user.getId())
                .orElseThrow(() -> new ForbiddenException("UNAUTHORIZED_DEVICE",
                        "Unauthorized Device! Please use your registered mobile phone."));

        long remaining = Math.max(0L, ChronoUnit.SECONDS.between(Instant.now(), loginChallenge.getExpiresAt()));
        String empIdentifier = user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername();
        String userIdEncoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(empIdentifier.getBytes(StandardCharsets.UTF_8));

        return LoginChallengeInitResponse.builder()
                .employeeId(empIdentifier)
                .name(user.getName())
                .designation(user.getTitle())
                .authType(device.getAuthType())
                .credentialId(device.getCredentialId())
                .rpId(deviceCryptoService.resolveRpId(httpRequest))
                .rpName(deviceCryptoService.getRpName())
                .userId(userIdEncoded)
                .webauthnChallenge(loginChallenge.getWebauthnChallenge())
                .expiresAt(loginChallenge.getExpiresAt())
                .remainingSeconds(remaining)
                .deviceAlreadyVerified(loginChallenge.isDeviceVerified())
                .build();
    }

    @Transactional(readOnly = true)
    public LoginChallengeStatusResponse getLoginChallengeStatus(String sessionId) {
        if (!StringUtils.hasText(sessionId)) {
            throw new BadRequestException("Session ID is required.");
        }
        LoginChallenge challenge = loginChallengeRepository
                .findBySessionBindingHash(CryptoTokenUtil.sha256Hex(sessionId.trim()))
                .orElseThrow(() -> new ResourceNotFoundException("Login session not found."));

        long remaining = Math.max(0L, ChronoUnit.SECONDS.between(Instant.now(), challenge.getExpiresAt()));
        String status;
        if (challenge.isUsed()) {
            status = "COMPLETED";
        } else if (challenge.getExpiresAt().isBefore(Instant.now())) {
            status = "EXPIRED";
        } else if (challenge.isDeviceVerified()) {
            status = "DEVICE_VERIFIED";
        } else {
            status = "WAITING_FOR_DEVICE";
        }

        return LoginChallengeStatusResponse.builder()
                .status(status)
                .remainingSeconds(remaining)
                .deviceVerified(challenge.isDeviceVerified())
                .completed(challenge.isUsed())
                .build();
    }

    @Transactional
    public AuthResponse claimLoginSession(ClaimLoginSessionRequest request, HttpServletRequest httpRequest) {
        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("claim_session:" + ip);

        LoginChallenge challenge = loginChallengeRepository
                .findBySessionBindingHash(CryptoTokenUtil.sha256Hex(request.getSessionId().trim()))
                .orElseThrow(() -> new ResourceNotFoundException("Login session not found."));

        if (!challenge.isUsed() || !challenge.isDeviceVerified()) {
            throw new BadRequestException("Mobile authentication has not been completed yet.");
        }
        if (challenge.isDesktopClaimed()) {
            throw new BadRequestException("SESSION_ALREADY_CLAIMED", "This login session has already been claimed.");
        }
        if (challenge.getAuthenticatedAt() == null
                || challenge.getAuthenticatedAt().plusSeconds(120).isBefore(Instant.now())) {
            throw new BadRequestException("SESSION_CLAIM_EXPIRED", "Desktop handoff window expired. Please generate a new QR code.");
        }

        User user = challenge.getUser();
        validateUserStatusForLogin(user);

        challenge.setDesktopClaimed(true);
        loginChallengeRepository.save(challenge);

        return issueUserTokenBundle(user);
    }

    @Transactional(noRollbackFor = {UnauthorizedException.class, AccountLockedException.class})
    public DeviceLoginRequestStatusDto submitUnauthorizedDeviceRequest(
            UnauthorizedDeviceLoginRequestDto request,
            HttpServletRequest httpRequest) {
        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("unauth_dev_req:" + ip);

        String challengeHash = CryptoTokenUtil.sha256Hex(request.getChallenge().trim());
        LoginChallenge challenge = loginChallengeRepository.findByChallengeHash(challengeHash)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid QR login challenge."));

        if (challenge.isUsed()) {
            throw new BadRequestException("This QR login challenge has already been used.");
        }
        if (challenge.getCreatedAt().plusSeconds(300).isBefore(Instant.now())) {
            throw new BadRequestException("Login session has expired. Please generate a new QR code and try again.");
        }

        User user = challenge.getUser();
        validateUserStatusForLogin(user);
        checkLockout(user);

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            handleFailedAuthAttempt(user, "Incorrect password during unauthorized device approval request", ip);
        }

        DeviceCryptoService.RegisteredDeviceCredential verifiedCred = deviceCryptoService.verifyRegistration(
                request.getDevice(),
                challenge.getWebauthnChallenge(),
                httpRequest
        );

        if (employeeDeviceRepository.existsByCredentialId(verifiedCred.credentialId())) {
            throw new ConflictException("This mobile device credential is already registered.");
        }

        if (deviceLoginRequestRepository.existsByUserIdAndCredentialIdAndRequestStatus(
                user.getId(), verifiedCred.credentialId(), QrRequestStatus.PENDING)) {
            throw new ConflictException("A pending device login request from this mobile device already exists.");
        }

        String ua = httpRequest != null ? httpRequest.getHeader("User-Agent") : null;
        if (ua != null && ua.length() > 250) {
            ua = ua.substring(0, 250);
        }

        DeviceLoginRequest saved = deviceLoginRequestRepository.save(DeviceLoginRequest.builder()
                .user(user)
                .credentialId(verifiedCred.credentialId())
                .publicKey(verifiedCred.encodedPublicKey())
                .authType(verifiedCred.authType())
                .signCount(verifiedCred.signCount())
                .deviceName(request.getDevice().getDeviceName().trim())
                .deviceType(request.getDevice().getDeviceType().trim())
                .userAgentSummary(ua)
                .challengeHash(challengeHash)
                .reason(StringUtils.hasText(request.getReason())
                        ? request.getReason().trim()
                        : "Login attempt from unregistered mobile device")
                .requestStatus(QrRequestStatus.PENDING)
                .build());

        auditLogService.log(user, "DEVICE_LOGIN_REQUESTED",
                "Submitted unauthorized device login request #" + saved.getId() + " (" + saved.getDeviceName() + ")");

        return DeviceLoginRequestStatusDto.builder()
                .requestId(saved.getId())
                .status(saved.getRequestStatus())
                .reviewNotes("Device login request sent to administrator. Please wait for approval.")
                .build();
    }

    @Transactional(readOnly = true)
    public DeviceLoginRequestStatusDto getUnauthorizedDeviceRequestStatus(Long requestId, String challenge) {
        if (!StringUtils.hasText(challenge)) {
            throw new BadRequestException("Challenge token is required.");
        }
        DeviceLoginRequest req = deviceLoginRequestRepository.findByIdWithUser(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Device login request not found."));

        String challengeHash = CryptoTokenUtil.sha256Hex(challenge.trim());
        if (!CryptoTokenUtil.constantTimeEquals(req.getChallengeHash(), challengeHash)) {
            throw new ForbiddenException("Invalid challenge reference for this device login request.");
        }

        return DeviceLoginRequestStatusDto.builder()
                .requestId(req.getId())
                .status(req.getRequestStatus())
                .reviewNotes(req.getReviewNotes())
                .build();
    }

    @Transactional
    public VerifyDeviceResponse verifyDevice(VerifyDeviceRequest request, HttpServletRequest httpRequest) {
        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("verify_dev:" + ip);

        LoginChallenge loginChallenge = loadActiveChallenge(request.getChallenge());
        User user = loginChallenge.getUser();
        validateUserStatusForLogin(user);
        checkLockout(user);

        EmployeeDevice activeDevice = employeeDeviceRepository.findByUserIdAndActiveTrue(user.getId())
                .orElseThrow(() -> new ForbiddenException("UNAUTHORIZED_DEVICE",
                        "Unauthorized Device! Please use your registered mobile phone."));

        try {
            long updatedSignCount = deviceCryptoService.verifyAuthentication(
                    activeDevice,
                    request.getAuthType(),
                    request.getCredentialId(),
                    loginChallenge.getWebauthnChallenge(),
                    request.getAuthenticatorData(),
                    request.getClientDataJSON(),
                    request.getUserHandle(),
                    request.getSignature(),
                    httpRequest
            );
            activeDevice.setSignCount(updatedSignCount);
            employeeDeviceRepository.save(activeDevice);
        } catch (ForbiddenException ex) {
            auditLogService.log(user, "DEVICE_VERIFICATION_FAILED",
                    "Rejected login attempt from unauthorized or mismatched mobile device (IP: " + ip + ")");
            throw ex;
        }

        String rawProofToken = CryptoTokenUtil.generateRandomToken(32);
        loginChallenge.setDeviceVerified(true);
        loginChallenge.setVerifiedDeviceCredentialId(activeDevice.getCredentialId());
        loginChallenge.setDeviceProofTokenHash(CryptoTokenUtil.sha256Hex(rawProofToken));
        loginChallengeRepository.save(loginChallenge);

        List<SecurityQuestionDto> questions = securityQuestionService.getConfiguredQuestionsForUser(user.getId());

        auditLogService.log(user, "DEVICE_VERIFICATION_SUCCESS",
                "Registered mobile device verified cryptographically (" + activeDevice.getAuthType() + ")");

        return VerifyDeviceResponse.builder()
                .deviceVerified(true)
                .deviceVerificationToken(rawProofToken)
                .employeeId(user.getEmployeeId() != null ? user.getEmployeeId() : user.getUsername())
                .employeeName(user.getName())
                .securityQuestions(questions)
                .message("Registered mobile device verified. Choose Password or Security Question authentication.")
                .build();
    }

    @Transactional(noRollbackFor = {UnauthorizedException.class, AccountLockedException.class})
    public AuthResponse passwordLogin(PasswordLoginRequest request, HttpServletRequest httpRequest) {
        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("pwd_login:" + ip);

        LoginChallenge challenge = loadVerifiedChallengeForFinalAuth(
                request.getChallenge(),
                request.getDeviceVerificationToken()
        );
        User user = challenge.getUser();
        validateUserStatusForLogin(user);
        checkLockout(user);

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            handleFailedAuthAttempt(user, "Incorrect password", ip);
        }

        return completeUserLogin(challenge, user, "QR_LOGIN_PASSWORD", httpRequest, ip);
    }

    @Transactional(noRollbackFor = {UnauthorizedException.class, AccountLockedException.class})
    public AuthResponse securityQuestionLogin(
            SecurityQuestionLoginRequest request,
            HttpServletRequest httpRequest) {
        String ip = requestIpResolver.resolveClientIp(httpRequest);
        rateLimitService.checkDefaultRateLimit("sq_login:" + ip);

        LoginChallenge challenge = loadVerifiedChallengeForFinalAuth(
                request.getChallenge(),
                request.getDeviceVerificationToken()
        );
        User user = challenge.getUser();
        validateUserStatusForLogin(user);
        checkLockout(user);

        if (!securityQuestionService.verifyConfiguredAnswers(user.getId(), request.getAnswers())) {
            handleFailedAuthAttempt(user, "Incorrect security question answer", ip);
        }

        return completeUserLogin(challenge, user, "QR_LOGIN_SECURITY_QUESTION", httpRequest, ip);
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request, HttpServletRequest httpRequest) {
        String tokenHash = CryptoTokenUtil.sha256Hex(request.getRefreshToken().trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token."));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new UnauthorizedException("Refresh token has expired or been revoked.");
        }

        User user = existing.getUser();
        validateUserStatusForLogin(user);

        String newRawRefresh = CryptoTokenUtil.generateRandomToken(48);
        String newRefreshHash = CryptoTokenUtil.sha256Hex(newRawRefresh);

        existing.setRevoked(true);
        existing.setReplacedByTokenHash(newRefreshHash);
        refreshTokenRepository.save(existing);

        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(newRefreshHash)
                .expiresAt(Instant.now().plusMillis(jwtTokenProvider.getRefreshExpirationMs()))
                .revoked(false)
                .build());

        String accessToken = jwtTokenProvider.generateToken(user);
        return AuthResponse.builder()
                .token(accessToken)
                .accessToken(accessToken)
                .refreshToken(newRawRefresh)
                .tokenType("Bearer")
                .expiresInSeconds(jwtTokenProvider.getAccessExpirationMs() / 1000L)
                .user(userService.toUserResponse(user))
                .build();
    }

    private LoginChallenge loadActiveChallenge(String rawChallenge) {
        if (!StringUtils.hasText(rawChallenge)) {
            throw new BadRequestException("QR login challenge token is required.");
        }
        LoginChallenge challenge = loginChallengeRepository
                .findByChallengeHash(CryptoTokenUtil.sha256Hex(rawChallenge.trim()))
                .orElseThrow(() -> new ResourceNotFoundException("Invalid QR login challenge."));

        if (challenge.isUsed()) {
            throw new BadRequestException("QR_ALREADY_USED", "This QR login code has already been used.");
        }
        if (challenge.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("QR_EXPIRED", "This QR login code has expired. Please generate a new QR code.");
        }
        return challenge;
    }

    private LoginChallenge loadVerifiedChallengeForFinalAuth(String rawChallenge, String deviceProofToken) {
        LoginChallenge challenge = loadActiveChallenge(rawChallenge);
        if (!challenge.isDeviceVerified() || !StringUtils.hasText(challenge.getDeviceProofTokenHash())) {
            throw new ForbiddenException("DEVICE_NOT_VERIFIED",
                    "Unauthorized Device! Registered mobile device verification is mandatory before login.");
        }
        String providedHash = CryptoTokenUtil.sha256Hex(deviceProofToken.trim());
        if (!CryptoTokenUtil.constantTimeEquals(challenge.getDeviceProofTokenHash(), providedHash)) {
            throw new ForbiddenException("INVALID_DEVICE_PROOF",
                    "Invalid device verification proof. Please scan the QR code again from your registered device.");
        }

        EmployeeDevice activeDevice = employeeDeviceRepository.findByUserIdAndActiveTrue(challenge.getUser().getId())
                .orElseThrow(() -> new ForbiddenException("UNAUTHORIZED_DEVICE",
                        "Unauthorized Device! Please use your registered mobile phone."));
        if (!activeDevice.getCredentialId().equals(challenge.getVerifiedDeviceCredentialId())) {
            throw new ForbiddenException("UNAUTHORIZED_DEVICE",
                    "Unauthorized Device! Please use your registered mobile phone.");
        }
        return challenge;
    }

    private void validateUserStatusForLogin(User user) {
        if (Boolean.FALSE.equals(user.getRegistrationCompleted())) {
            throw new ForbiddenException("REGISTRATION_INCOMPLETE", "Registration has not been completed.");
        }
        switch (user.getStatus()) {
            case PENDING -> throw new ForbiddenException("PENDING_APPROVAL",
                    "Your account is waiting for admin approval.");
            case REJECTED -> throw new ForbiddenException("REJECTED",
                    "Your access request has been rejected. Please contact the administrator.");
            case SUSPENDED -> throw new ForbiddenException("SUSPENDED",
                    "Your account has been suspended. Please contact the administrator.");
            case ACTIVE -> {
                // Allowed
            }
        }
    }

    private void checkLockout(User user) {
        if (user.getLockoutUntil() != null && user.getLockoutUntil().isAfter(Instant.now())) {
            long minsRemaining = Math.max(1L, ChronoUnit.MINUTES.between(Instant.now(), user.getLockoutUntil()) + 1);
            throw new AccountLockedException(
                    "Account is temporarily locked due to repeated failed authentication attempts. Try again in " + minsRemaining + " minute(s)."
            );
        }
    }

    private void handleFailedAuthAttempt(User user, String reason, String ip) {
        int currentAttempts = user.getFailedLoginAttempts() != null ? user.getFailedLoginAttempts() : 0;
        int attempts = currentAttempts + 1;
        user.setFailedLoginAttempts(attempts);

        if (attempts >= maxFailedAttempts) {
            user.setLockoutUntil(Instant.now().plus(lockoutMinutes, ChronoUnit.MINUTES));
            userRepository.save(user);
            auditLogService.log(user, "ACCOUNT_LOCKED",
                    reason + " - account locked for " + lockoutMinutes + " minutes (IP: " + ip + ")");
            throw new AccountLockedException(
                    "Too many failed authentication attempts. Your account has been temporarily locked for " + lockoutMinutes + " minutes."
            );
        }

        userRepository.save(user);
        auditLogService.log(user, "LOGIN_FAILED",
                reason + " (attempt " + attempts + "/" + maxFailedAttempts + ", IP: " + ip + ")");
        int remaining = maxFailedAttempts - attempts;
        throw new UnauthorizedException("Authentication failed (" + reason + "). Remaining attempts before lockout: " + remaining);
    }

    private AuthResponse completeUserLogin(
            LoginChallenge challenge,
            User user,
            String auditAction,
            HttpServletRequest httpRequest,
            String ip) {

        Instant now = Instant.now();
        challenge.setUsed(true);
        challenge.setAuthenticatedAt(now);
        challenge.setDesktopClaimed(false);
        loginChallengeRepository.save(challenge);

        user.setFailedLoginAttempts(0);
        user.setLockoutUntil(null);
        user.setPresence(UserPresence.ONLINE);
        user.setLastLogin(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a")));
        userRepository.save(user);

        String userAgent = httpRequest != null ? httpRequest.getHeader("User-Agent") : "Mobile QR";
        userService.recordLogin(user, ip, userAgent);

        auditLogService.log(user, auditAction,
                "Employee authenticated successfully via mobile QR & registered device");

        return issueUserTokenBundle(user);
    }

    private AuthResponse issueUserTokenBundle(User user) {
        Instant now = Instant.now();
        String accessToken = jwtTokenProvider.generateToken(user);
        String rawRefreshToken = CryptoTokenUtil.generateRandomToken(48);
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(CryptoTokenUtil.sha256Hex(rawRefreshToken))
                .expiresAt(now.plusMillis(jwtTokenProvider.getRefreshExpirationMs()))
                .revoked(false)
                .build());

        return AuthResponse.builder()
                .token(accessToken)
                .accessToken(accessToken)
                .refreshToken(rawRefreshToken)
                .tokenType("Bearer")
                .expiresInSeconds(jwtTokenProvider.getAccessExpirationMs() / 1000L)
                .user(userService.toUserResponse(user))
                .build();
    }
}
