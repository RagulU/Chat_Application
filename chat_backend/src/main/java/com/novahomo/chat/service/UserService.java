package com.novahomo.chat.service;

import com.novahomo.chat.config.JwtTokenProvider;
import com.novahomo.chat.dto.request.ChangePasswordRequest;
import com.novahomo.chat.dto.request.CreateUserRequest;
import com.novahomo.chat.dto.request.LoginRequest;
import com.novahomo.chat.dto.request.PromoteUserRequest;
import com.novahomo.chat.dto.request.UpdateUserRequest;
import com.novahomo.chat.dto.response.AuthResponse;
import com.novahomo.chat.dto.response.LoginRecordResponse;
import com.novahomo.chat.dto.response.UserResponse;
import com.novahomo.chat.model.EmployeeDevice;
import com.novahomo.chat.model.Group;
import com.novahomo.chat.model.GroupMember;
import com.novahomo.chat.model.LoginRecord;
import com.novahomo.chat.model.User;
import com.novahomo.chat.model.UserPresence;
import com.novahomo.chat.model.UserRole;
import com.novahomo.chat.model.UserStatus;
import com.novahomo.chat.repository.DeviceLoginRequestRepository;
import com.novahomo.chat.repository.DeviceResetRequestRepository;
import com.novahomo.chat.repository.EmployeeDeviceRepository;
import com.novahomo.chat.repository.EmployeeSecurityAnswerRepository;
import com.novahomo.chat.repository.GroupMemberRepository;
import com.novahomo.chat.repository.GroupRepository;
import com.novahomo.chat.repository.LoginChallengeRepository;
import com.novahomo.chat.repository.LoginRecordRepository;
import com.novahomo.chat.repository.QrOnboardingRequestRepository;
import com.novahomo.chat.repository.RefreshTokenRepository;
import com.novahomo.chat.repository.RegistrationTokenRepository;
import com.novahomo.chat.repository.UserRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final LoginRecordRepository loginRecordRepository;
    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final EmployeeDeviceRepository employeeDeviceRepository;
    private final EmployeeSecurityAnswerRepository employeeSecurityAnswerRepository;
    private final RegistrationTokenRepository registrationTokenRepository;
    private final LoginChallengeRepository loginChallengeRepository;
    private final QrOnboardingRequestRepository qrOnboardingRequestRepository;
    private final DeviceResetRequestRepository deviceResetRequestRepository;
    private final DeviceLoginRequestRepository deviceLoginRequestRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuditLogService auditLogService;

    @PersistenceContext
    private EntityManager entityManager;

    public UserResponse toUserResponse(User user) {
        if (user == null) return null;
        EmployeeDevice device = employeeDeviceRepository.findByUserIdAndActiveTrue(user.getId()).orElse(null);
        return UserResponse.fromEntity(
                user,
                device != null,
                device != null ? device.getDeviceName() : null,
                device != null ? device.getAuthType().name() : null
        );
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String ipAddress, String userAgent) {
        String cleanIdentifier = request.getIdentifier().trim().toLowerCase();

        User user = userRepository.findByUsernameOrEmail(cleanIdentifier)
                .orElseThrow(() -> new IllegalArgumentException("No account found matching this username, email, or employee ID."));

        if (Boolean.FALSE.equals(user.getRegistrationCompleted())) {
            throw new IllegalStateException("Registration is not completed yet. Please scan your registration QR code on your mobile phone.");
        }
        if (user.getStatus() == UserStatus.PENDING) {
            throw new IllegalStateException("Your account is waiting for Administrator approval.");
        }
        if (user.getStatus() == UserStatus.REJECTED) {
            throw new IllegalStateException("Your access request was rejected by the Administrator. Please contact support.");
        }
        if (user.getStatus() == UserStatus.SUSPENDED) {
            throw new IllegalStateException("This account has been deactivated by the Administrator. Please contact support.");
        }
        if (user.getLockoutUntil() != null && user.getLockoutUntil().isAfter(Instant.now())) {
            throw new IllegalStateException("Account is temporarily locked due to repeated failed attempts. Please try again later.");
        }
        if (employeeDeviceRepository.existsByUserIdAndActiveTrue(user.getId())) {
            throw new IllegalStateException("This account uses QR Mobile Device Binding. Please switch to the QR Login tab and verify with your registered phone.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid password. Please check your corporate credentials.");
        }

        // Update presence and last login
        user.setPresence(UserPresence.ONLINE);
        user.setLastLogin(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a")));
        userRepository.save(user);

        // Record login
        recordLogin(user, ipAddress, userAgent);

        String token = tokenProvider.generateToken(user);
        return AuthResponse.builder()
                .token(token)
                .accessToken(token)
                .tokenType("Bearer")
                .expiresInSeconds(tokenProvider.getAccessExpirationMs() / 1000L)
                .user(toUserResponse(user))
                .build();
    }

    private boolean isAdminOrTL(User user) {
        return user != null && (user.getRole() == UserRole.ADMIN || user.getRole() == UserRole.TL);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request, User adminActor) {
        String cleanUsername = request.getUsername().trim().toLowerCase().replaceAll("[@\\s]", "");
        String cleanEmail = request.getEmail().trim().toLowerCase();
        String cleanEmployeeId = (request.getEmployeeId() != null && !request.getEmployeeId().isBlank())
                ? request.getEmployeeId().trim()
                : null;

        if (cleanEmployeeId != null && userRepository.existsByEmployeeIdIgnoreCase(cleanEmployeeId)) {
            throw new IllegalArgumentException("Employee ID " + cleanEmployeeId + " is already assigned.");
        }
        if (userRepository.existsByUsernameIgnoreCase(cleanUsername)) {
            throw new IllegalArgumentException("Username @" + cleanUsername + " is already taken.");
        }
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            throw new IllegalArgumentException("Email " + cleanEmail + " is already registered.");
        }

        String rawPassword = (request.getPassword() != null && !request.getPassword().isBlank())
                ? request.getPassword().trim()
                : "password123";

        String defaultAvatar = (request.getAvatar() != null && !request.getAvatar().isBlank())
                ? request.getAvatar()
                : "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80";

        UserRole role = request.getRole() != null ? request.getRole() : UserRole.EMPLOYEE;
        String defaultTitle = role == UserRole.INTERN
                ? "Engineering Intern"
                : role == UserRole.TL
                ? "Team Leader"
                : "Software Engineer";

        String phoneVal = (request.getPhone() != null && !request.getPhone().isBlank())
                ? request.getPhone().trim()
                : null;

        User newUser = User.builder()
                .employeeId(cleanEmployeeId)
                .name(request.getName().trim())
                .username(cleanUsername)
                .email(cleanEmail)
                .password(passwordEncoder.encode(rawPassword))
                .avatar(defaultAvatar)
                .role(role)
                .status(UserStatus.ACTIVE)
                .presence(UserPresence.ONLINE)
                .department(request.getDepartment() != null ? request.getDepartment() : "General")
                .title(request.getTitle() != null ? request.getTitle() : defaultTitle)
                .shiftHours(request.getShiftHours() != null ? request.getShiftHours() : "09:00 AM - 05:30 PM")
                .phone(phoneVal)
                .passwordChanged(false)
                .build();

        User saved = userRepository.save(newUser);
        enrollUserInDefaultChannels(saved);

        String actorRoleLabel = adminActor.getRole() == UserRole.TL ? "TL" : "Admin";
        auditLogService.log(adminActor, "CREATE_USER",
                String.format("%s provisioned %s account for %s (@%s)",
                        actorRoleLabel, role.getValue().toUpperCase(), saved.getName(), saved.getUsername()));

        return toUserResponse(saved);
    }

    public void enrollUserInDefaultChannels(User user) {
        List<Group> defaultGroups = groupRepository.findPublicGroups();
        groupRepository.findByIsAdminHelpdeskTrue().ifPresent(defaultGroups::add);
        boolean isGroupAdmin = user.getRole() == UserRole.TL || user.getRole() == UserRole.ADMIN;
        for (Group g : defaultGroups) {
            if (!groupMemberRepository.existsByGroupIdAndUserId(g.getId(), user.getId())) {
                GroupMember gm = GroupMember.builder()
                        .id(new GroupMember.GroupMemberId(g.getId(), user.getId()))
                        .group(g)
                        .user(user)
                        .isGroupAdmin(isGroupAdmin)
                        .joinedAt(LocalDateTime.now())
                        .build();
                groupMemberRepository.save(gm);
            }
        }
    }

    @Transactional
    public UserResponse updateUser(String userId, UpdateUserRequest request, User actor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        // Only Admin, TL, or the user themselves can update their profile
        if (!isAdminOrTL(actor) && !actor.getId().equals(userId)) {
            throw new SecurityException("Unauthorized to modify this user account.");
        }

        if (request.getName() != null && !request.getName().isBlank()) {
            user.setName(request.getName().trim());
        }
        if (request.getUsername() != null && !request.getUsername().isBlank()) {
            String newUsername = request.getUsername().trim().toLowerCase().replaceAll("[@\\s]", "");
            if (!newUsername.equalsIgnoreCase(user.getUsername()) && userRepository.existsByUsernameIgnoreCase(newUsername)) {
                throw new IllegalArgumentException("Username @" + newUsername + " is already taken.");
            }
            user.setUsername(newUsername);
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String newEmail = request.getEmail().trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(newEmail)) {
                throw new IllegalArgumentException("Email " + newEmail + " is already registered.");
            }
            user.setEmail(newEmail);
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword().trim()));
        }
        if (request.getAvatar() != null && !request.getAvatar().isBlank()) {
            user.setAvatar(request.getAvatar());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone().trim());
        }

        // Administrative fields: Admin or TL can change employeeId, department, role, status, shift hours
        if (isAdminOrTL(actor)) {
            if (request.getEmployeeId() != null) {
                String cleanEmpId = request.getEmployeeId().trim();
                if (cleanEmpId.isEmpty()) {
                    user.setEmployeeId(null);
                } else {
                    if (!cleanEmpId.equalsIgnoreCase(user.getEmployeeId())
                            && userRepository.existsByEmployeeIdIgnoreCase(cleanEmpId)) {
                        throw new IllegalArgumentException("Employee ID " + cleanEmpId + " is already assigned.");
                    }
                    user.setEmployeeId(cleanEmpId);
                }
            }
            if (request.getDepartment() != null) user.setDepartment(request.getDepartment());
            if (request.getTitle() != null) user.setTitle(request.getTitle());
            if (request.getRole() != null) user.setRole(request.getRole());
            if (request.getStatus() != null) user.setStatus(request.getStatus());
            if (request.getShiftHours() != null) user.setShiftHours(request.getShiftHours());
        }

        User updated = userRepository.save(user);
        auditLogService.log(actor, "UPDATE_USER", "Updated profile attributes for " + updated.getName());
        return toUserResponse(updated);
    }

    @Transactional
    public UserResponse changePassword(User actor, ChangePasswordRequest request) {
        User user = userRepository.findById(actor.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + actor.getId()));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        String newPass = request.getNewPassword().trim();
        if (newPass.length() < 4) {
            throw new IllegalArgumentException("New password must be at least 4 characters long.");
        }

        user.setPassword(passwordEncoder.encode(newPass));
        user.setPasswordChanged(true);
        user.setPasswordChangedAt(LocalDateTime.now());
        User saved = userRepository.save(user);
        refreshTokenRepository.revokeAllActiveByUserId(saved.getId());

        auditLogService.log(saved, "PASSWORD_CHANGED",
                String.format("Password changed by %s (@%s)", saved.getName(), saved.getUsername()));

        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updateChatBackground(String userId, String chatBackground, User actor) {
        if (!isAdminOrTL(actor) && !actor.getId().equals(userId)) {
            throw new SecurityException("Unauthorized to update chat background for this user.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        user.setChatBackground(chatBackground);
        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional
    public void logout(User actor) {
        if (actor == null) return;
        userRepository.findById(actor.getId()).ifPresent(user -> {
            user.setPresence(UserPresence.OFFLINE);
            user.setTokensInvalidBefore(Instant.now());
            userRepository.save(user);
            refreshTokenRepository.revokeAllActiveByUserId(user.getId());

            List<LoginRecord> todayRecords = loginRecordRepository.findByUserIdOrderByDateDesc(user.getId());
            todayRecords.stream()
                    .filter(r -> "active".equalsIgnoreCase(r.getStatus()))
                    .findFirst()
                    .ifPresent(rec -> {
                        rec.setLogoutTime(LocalDateTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")));
                        rec.setStatus("completed");
                        loginRecordRepository.save(rec);
                    });
        });
    }

    @Transactional
    public UserResponse promoteUser(String userId, PromoteUserRequest request, User adminActor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        UserRole previousRole = user.getRole();
        user.setRole(request.getRole());
        user.setPromotedAt(LocalDateTime.now());

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            user.setTitle(request.getTitle().trim());
        } else if (request.getRole() == UserRole.EMPLOYEE) {
            user.setTitle("Full-Time " + user.getDepartment() + " Engineer");
        } else if (request.getRole() == UserRole.TL) {
            user.setTitle(user.getDepartment() + " Team Leader");
        }

        if (request.getDepartment() != null && !request.getDepartment().isBlank()) {
            user.setDepartment(request.getDepartment().trim());
        }

        User saved = userRepository.save(user);
        auditLogService.log(adminActor, "PROMOTED_ROLE",
                String.format("Promoted %s from %s to %s (%s)",
                        saved.getName(), previousRole.getValue().toUpperCase(),
                        saved.getRole().getValue().toUpperCase(), saved.getTitle()));

        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updateUserStatus(String userId, UserStatus status, User adminActor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        user.setStatus(status);
        if (status == UserStatus.SUSPENDED || status == UserStatus.REJECTED) {
            user.setTokensInvalidBefore(Instant.now());
            refreshTokenRepository.revokeAllActiveByUserId(user.getId());
            loginChallengeRepository.invalidateUnusedByUserId(user.getId());
        } else if (status == UserStatus.ACTIVE) {
            user.setFailedLoginAttempts(0);
            user.setLockoutUntil(null);
            if (user.getApprovedAt() == null) {
                user.setApprovedAt(Instant.now());
            }
            enrollUserInDefaultChannels(user);
        }
        User saved = userRepository.save(user);

        String action = (status == UserStatus.SUSPENDED) ? "SUSPEND_USER"
                : (status == UserStatus.REJECTED) ? "REJECT_USER"
                : "ACTIVATE_USER";
        auditLogService.log(adminActor, action,
                String.format("Account for %s was marked as %s", saved.getName(), status.getValue().toUpperCase()));

        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updateProfileAvatar(String userId, String avatarUrl, User actor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        // User can update their own avatar, or Admin/TL can update anyone's avatar
        if (!isAdminOrTL(actor) && !actor.getId().equals(userId)) {
            throw new SecurityException("Unauthorized to change avatar for this user.");
        }

        user.setAvatar(avatarUrl);
        User saved = userRepository.save(user);

        auditLogService.log(actor, "UPDATE_AVATAR", "Updated profile picture for " + saved.getName());
        return toUserResponse(saved);
    }

    @Transactional
    public void deleteUser(String userId, User adminActor) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

        if (user.getRole() == UserRole.ADMIN) {
            throw new IllegalStateException("Primary Administrator account cannot be deleted.");
        }

        String deletedName = user.getName();
        String deletedUsername = user.getUsername();

        // Detach or remove child references cleanly before deleting user
        entityManager.createQuery("UPDATE AuditLog a SET a.actor = NULL WHERE a.actor.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE Group g SET g.createdBy = NULL WHERE g.createdBy.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE QrOnboardingRequest q SET q.reviewedBy = NULL WHERE q.reviewedBy.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE DeviceResetRequest d SET d.reviewedBy = NULL WHERE d.reviewedBy.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE DeviceLoginRequest d SET d.reviewedBy = NULL WHERE d.reviewedBy.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        refreshTokenRepository.deleteByUserId(userId);
        loginChallengeRepository.deleteByUserId(userId);
        registrationTokenRepository.deleteByUserId(userId);
        deviceResetRequestRepository.deleteByUserId(userId);
        deviceLoginRequestRepository.deleteByUserId(userId);
        qrOnboardingRequestRepository.deleteByUserId(userId);
        employeeSecurityAnswerRepository.deleteByUserId(userId);
        employeeDeviceRepository.deleteByUserId(userId);
        entityManager.createQuery("DELETE FROM MessageReaction r WHERE r.user.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE Message m SET m.replyTo = NULL WHERE m.replyTo.id IN (SELECT msg.id FROM Message msg WHERE msg.sender.id = :uid)")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM Message m WHERE m.sender.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM GroupMember gm WHERE gm.user.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM AccessRequest ar WHERE ar.user.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM LoginRecord lr WHERE lr.user.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM MeetingSignal ms WHERE ms.fromUserId = :uid OR ms.toUserId = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM MeetingMessage mm WHERE mm.sender.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM MeetingParticipant mp WHERE mp.user.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("UPDATE MeetingRoom mr SET mr.host = :actor WHERE mr.host.id = :uid")
                .setParameter("actor", adminActor).setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM CallSession cs WHERE cs.caller.id = :uid OR cs.callee.id = :uid")
                .setParameter("uid", userId).executeUpdate();
        entityManager.createQuery("DELETE FROM Group g WHERE g.directUser1.id = :uid OR g.directUser2.id = :uid")
                .setParameter("uid", userId).executeUpdate();

        entityManager.flush();
        userRepository.delete(user);
        auditLogService.log(adminActor, "DELETE_USER", "Deleted user " + deletedName + " (@" + deletedUsername + ")");
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        var activeDevices = employeeDeviceRepository.findAllByOrderByRegisteredAtDesc().stream()
                .filter(EmployeeDevice::isActive)
                .collect(Collectors.toMap(
                        d -> d.getUser().getId(),
                        d -> d,
                        (first, ignored) -> first
                ));
        return userRepository.findAllByOrderByCreatedAtAsc().stream()
                .map(u -> {
                    EmployeeDevice dev = activeDevices.get(u.getId());
                    return UserResponse.fromEntity(
                            u,
                            dev != null,
                            dev != null ? dev.getDeviceName() : null,
                            dev != null ? dev.getAuthType().name() : null
                    );
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(String id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
        return toUserResponse(user);
    }

    @Transactional
    public void recordLogin(User user, String ipAddress, String userAgent) {
        String device = parseDevice(userAgent);
        LoginRecord record = LoginRecord.builder()
                .user(user)
                .date(LocalDate.now())
                .loginTime(LocalDateTime.now().format(DateTimeFormatter.ofPattern("hh:mm a")))
                .hoursLogged(8.0)
                .status("active")
                .ipAddress(ipAddress != null ? ipAddress : "127.0.0.1")
                .device(device)
                .location("HQ Network")
                .build();
        loginRecordRepository.save(record);
    }

    public List<LoginRecord> getLoginRecordsForUser(String userId) {
        return loginRecordRepository.findByUserIdOrderByDateDesc(userId);
    }

    public List<LoginRecord> getAllLoginRecords() {
        return loginRecordRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<LoginRecordResponse> getAllLoginRecordResponses() {
        return loginRecordRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(LoginRecordResponse::fromEntity)
                .collect(Collectors.toList());
    }

    private String parseDevice(String userAgent) {
        if (userAgent == null) return "Desktop Browser";
        if (userAgent.contains("Mobile") || userAgent.contains("Android") || userAgent.contains("iPhone")) {
            return "Mobile Device";
        }
        if (userAgent.contains("Windows")) return "Windows Desktop";
        if (userAgent.contains("Macintosh")) return "macOS Desktop";
        if (userAgent.contains("Linux")) return "Linux Workstation";
        return "Web Browser";
    }
}
