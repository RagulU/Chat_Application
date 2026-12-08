-- ==============================================================================
-- Seed Data for NovaHomo Chat Application
-- Note: When the Spring Boot application starts with an empty database,
-- DataInitializer.java will also automatically seed this data with BCrypt hashes.
-- ==============================================================================

-- 1. Default Administrator (Nova Hamo Tech) only
-- Note: Password for admin account is 'admin123'
INSERT INTO users (id, name, username, email, password, avatar, role, status, presence, department, title, phone, shift_hours, created_at)
VALUES
('user-sarah', 'Nova Hamo Tech', 'admin', 'admin@company.com', '$2a$10$7Q2X9uQZ8.yL4S1zW5kEouo6G.F5t.nF1xM1dG5r8g8H0y8a4/5a.', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80', 'ADMIN', 'ACTIVE', 'ONLINE', 'Executive Management', 'Lead System Administrator', '+1 (555) 019-2831', '09:00 AM - 05:30 PM', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- 2. Chat Channels
INSERT INTO chat_groups (id, name, description, type, topic, created_by_id, is_admin_helpdesk, is_archived, created_at)
VALUES
('group-admin-helpdesk', 'chat-with-admin', 'Direct priority terminal channel to Organization Administrator (Nova Hamo Tech) for all member inquiries, permissions, and assistance', 'ADMIN_SUPPORT', 'Official channel to chat directly with Nova Hamo Tech (Org Admin)', 'user-sarah', TRUE, FALSE, CURRENT_TIMESTAMP),
('group-general', 'general-public', 'Company-wide open discussions, town hall announcements, and cross-team coordination', 'PUBLIC', 'Company-wide open discussion channel', 'user-sarah', FALSE, FALSE, CURRENT_TIMESTAMP),
('group-engineering', 'engineering-core', 'Confidential engineering architecture, deployment pipelines, code reviews, and system design', 'PRIVATE', 'Restricted: Full-time Core Engineers only', 'user-sarah', FALSE, FALSE, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- 3. Group Members
INSERT INTO group_members (group_id, user_id, is_group_admin, joined_at)
VALUES
('group-admin-helpdesk', 'user-sarah', TRUE, CURRENT_TIMESTAMP),
('group-general', 'user-sarah', TRUE, CURRENT_TIMESTAMP),
('group-engineering', 'user-sarah', TRUE, CURRENT_TIMESTAMP)
ON CONFLICT (group_id, user_id) DO NOTHING;

-- 4. Initial Audit Entry
INSERT INTO audit_logs (id, actor_id, action, target, timestamp)
VALUES
('audit-init', 'user-sarah', 'INITIALIZED_WORKSPACE', 'NovaHomo Workspace initialized under Admin Nova Hamo Tech', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;
