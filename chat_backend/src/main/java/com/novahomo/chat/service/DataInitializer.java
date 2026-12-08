package com.novahomo.chat.service;

import com.novahomo.chat.model.*;
import com.novahomo.chat.repository.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final GroupRepository groupRepository;
    private final GroupMemberRepository groupMemberRepository;
    private final MessageRepository messageRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityQuestionRepository securityQuestionRepository;
    private final PasswordEncoder passwordEncoder;

    @PersistenceContext
    private EntityManager entityManager;

    private void ensureRoleCheckConstraintIncludesTL() {
        try {
            entityManager.createNativeQuery("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check").executeUpdate();
            entityManager.createNativeQuery(
                    "ALTER TABLE users ADD CONSTRAINT users_role_check " +
                    "CHECK (role IN ('ADMIN', 'TL', 'EMPLOYEE', 'INTERN', 'MODERATOR'))"
            ).executeUpdate();
        } catch (Exception ex) {
            log.warn("Skipped updating users_role_check constraint: {}", ex.getMessage());
        }
    }

    private void ensureStatusCheckConstraintIncludesRejected() {
        try {
            entityManager.createNativeQuery("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check").executeUpdate();
            entityManager.createNativeQuery(
                    "ALTER TABLE users ADD CONSTRAINT users_status_check " +
                    "CHECK (status IN ('ACTIVE', 'PENDING', 'REJECTED', 'SUSPENDED'))"
            ).executeUpdate();
        } catch (Exception ex) {
            log.warn("Skipped updating users_status_check constraint: {}", ex.getMessage());
        }
    }

    private void backfillLegacyQrUserDefaults() {
        try {
            entityManager.createNativeQuery("UPDATE users SET registration_completed = TRUE WHERE registration_completed IS NULL").executeUpdate();
            entityManager.createNativeQuery("UPDATE users SET failed_login_attempts = 0 WHERE failed_login_attempts IS NULL").executeUpdate();
        } catch (Exception ex) {
            log.debug("Skipped legacy user column backfill: {}", ex.getMessage());
        }
    }

    private void seedSecurityQuestions() {
        if (securityQuestionRepository.count() > 0) {
            return;
        }
        List<String> defaults = List.of(
                "What is your favourite food?",
                "Who is your best friend?",
                "What is your favourite colour?",
                "What is your childhood nickname?",
                "What is your favourite movie?",
                "What is your favourite place?",
                "What is your favourite sport?",
                "What is your dream destination?",
                "What is your favourite subject?",
                "What is your favourite animal?"
        );
        for (String text : defaults) {
            securityQuestionRepository.save(SecurityQuestion.builder()
                    .questionText(text)
                    .active(true)
                    .build());
        }
        log.info("Seeded {} security questions for QR authentication.", defaults.size());
    }

    @Override
    @Transactional
    public void run(String... args) {
        ensureRoleCheckConstraintIncludesTL();
        ensureStatusCheckConstraintIncludesRejected();
        backfillLegacyQrUserDefaults();
        seedSecurityQuestions();

        if (userRepository.count() > 0) {
            log.info("Database already contains data. Skipping initial seeding.");
            return;
        }

        log.info("Seeding initial Admin account, channels, and admin helpdesk...");

        // 1. Seed Primary Admin only
        User admin = User.builder()
                .id("user-sarah")
                .name("Nova Hamo Tech")
                .username("admin")
                .email("admin@company.com")
                .password(passwordEncoder.encode("admin123"))
                .avatar("https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80")
                .role(UserRole.ADMIN)
                .status(UserStatus.ACTIVE)
                .presence(UserPresence.ONLINE)
                .department("Executive Management")
                .title("Lead System Administrator")
                .phone("+1 (555) 019-2831")
                .lastLogin("2026-11-20 08:30 AM")
                .shiftHours("09:00 AM - 05:30 PM")
                .build();
        admin = userRepository.save(admin);

        // 2. Seed Admin Helpdesk Channel
        Group helpdesk = Group.builder()
                .id("group-admin-helpdesk")
                .name("chat-with-admin")
                .description("Direct priority terminal channel to Organization Administrator (Nova Hamo Tech) for all member inquiries, permissions, and assistance")
                .type(GroupType.ADMIN_SUPPORT)
                .topic("Official channel to chat directly with Nova Hamo Tech (Org Admin)")
                .createdBy(admin)
                .isAdminHelpdesk(true)
                .isArchived(false)
                .build();
        helpdesk = groupRepository.save(helpdesk);

        GroupMember helpdeskAdmin = GroupMember.builder()
                .id(new GroupMember.GroupMemberId(helpdesk.getId(), admin.getId()))
                .group(helpdesk)
                .user(admin)
                .isGroupAdmin(true)
                .joinedAt(LocalDateTime.now())
                .build();
        groupMemberRepository.save(helpdeskAdmin);

        // Helpdesk initial message
        Message m1 = Message.builder()
                .group(helpdesk)
                .sender(admin)
                .content("👋 Welcome to the Admin Direct Line. Internal personnel (employees, interns, and team leaders) can use this chat terminal to communicate directly with me (Nova Hamo Tech - Org Admin) for access permits, promotions, group approvals, or assistance.")
                .isPinned(true)
                .build();
        messageRepository.save(m1);

        // 3. Seed Public Group
        Group general = Group.builder()
                .id("group-general")
                .name("general-public")
                .description("Company-wide open discussions, town hall announcements, and cross-team coordination")
                .type(GroupType.PUBLIC)
                .topic("Company-wide open discussion channel")
                .createdBy(admin)
                .build();
        general = groupRepository.save(general);

        GroupMember generalAdmin = GroupMember.builder()
                .id(new GroupMember.GroupMemberId(general.getId(), admin.getId()))
                .group(general)
                .user(admin)
                .isGroupAdmin(true)
                .joinedAt(LocalDateTime.now())
                .build();
        groupMemberRepository.save(generalAdmin);

        // 4. Seed Private Group: Engineering Core
        Group engineering = Group.builder()
                .id("group-engineering")
                .name("engineering-core")
                .description("Confidential engineering architecture, deployment pipelines, code reviews, and system design")
                .type(GroupType.PRIVATE)
                .topic("Restricted: Full-time Core Engineers only")
                .createdBy(admin)
                .build();
        engineering = groupRepository.save(engineering);

        GroupMember engAdmin = GroupMember.builder()
                .id(new GroupMember.GroupMemberId(engineering.getId(), admin.getId()))
                .group(engineering)
                .user(admin)
                .isGroupAdmin(true)
                .joinedAt(LocalDateTime.now())
                .build();
        groupMemberRepository.save(engAdmin);

        // Initial audit log
        AuditLog audit = AuditLog.builder()
                .actor(admin)
                .action("INITIALIZED_WORKSPACE")
                .target("NovaHomo Workspace initialized under Admin Nova Hamo Tech")
                .timestamp(LocalDateTime.now())
                .build();
        auditLogRepository.save(audit);

        log.info("Database initialization completed successfully.");
    }
}
