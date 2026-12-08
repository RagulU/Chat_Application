import type { User, Group, Message, AccessRequest, AuditLogItem, LoginRecord } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'user-sarah',
    name: 'Nova Hamo Tech',
    username: 'admin',
    email: 'admin@company.com',
    password: 'admin123',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    role: 'admin',
    status: 'active',
    presence: 'online',
    department: 'Executive Management',
    title: 'Lead System Administrator',
    joinedAt: '2024-01-15',
    phone: '+1 (555) 019-2831',
    lastLogin: '2026-11-20 08:30 AM',
    shiftHours: '09:00 AM - 05:30 PM'
  }
];

export const INITIAL_GROUPS: Group[] = [
  {
    id: 'group-admin-helpdesk',
    name: 'chat-with-admin',
    description: 'Direct priority terminal channel to Organization Administrator (Nova Hamo Tech) for all member inquiries, permissions, and assistance',
    type: 'admin-support',
    topic: 'Official channel to chat directly with Nova Hamo Tech (Org Admin)',
    createdById: 'user-sarah',
    createdByRole: 'admin',
    createdAt: '2024-01-15T08:00:00Z',
    adminIds: ['user-sarah'],
    memberIds: ['user-sarah'],
    isAdminHelpdesk: true
  },
  {
    id: 'group-general',
    name: 'general-public',
    description: 'Open company-wide public channel. All employees and interns can join and converse.',
    type: 'public',
    topic: 'Official organization updates and open discussions',
    createdById: 'user-sarah',
    createdByRole: 'admin',
    createdAt: '2024-01-15T09:00:00Z',
    adminIds: ['user-sarah'],
    memberIds: ['user-sarah']
  },
  {
    id: 'group-engineering',
    name: 'engineering-core',
    description: 'Confidential engineering architecture, deployment pipelines, code reviews, and system design.',
    type: 'private',
    topic: 'Restricted: Full-time Core Engineers only',
    createdById: 'user-sarah',
    createdByRole: 'admin',
    createdAt: '2024-02-10T14:00:00Z',
    adminIds: ['user-sarah'],
    memberIds: ['user-sarah']
  }
];

export const INITIAL_MESSAGES: Message[] = [
  {
    id: 'msg-admin-1',
    groupId: 'group-admin-helpdesk',
    senderId: 'user-sarah',
    content: '👋 Welcome to the Admin Direct Line. Internal personnel (employees, interns, and team leaders) can use this chat terminal to communicate directly with me (Nova Hamo Tech - Org Admin) for access permits, promotions, group approvals, or assistance.',
    createdAt: '2026-11-20T08:35:00Z',
    reactions: {},
    isPinned: true
  },
  {
    id: 'msg-general-1',
    groupId: 'group-general',
    senderId: 'user-sarah',
    content: 'Welcome to the NovaHomo Internal Chat platform. As Organization Administrator, I govern member provisioning, group creation (public & private), and access permissions. File sharing up to 1GB and emoji reactions are enabled! 🚀',
    createdAt: '2026-11-20T09:00:00Z',
    reactions: {},
    isPinned: true
  }
];

export const INITIAL_REQUESTS: AccessRequest[] = [];

export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'audit-1',
    actorId: 'user-sarah',
    action: 'INITIALIZED_WORKSPACE',
    target: 'NovaHomo Workspace initialized under Admin Nova Hamo Tech',
    timestamp: '2026-11-20T08:00:00Z'
  }
];

export const INITIAL_LOGIN_RECORDS: LoginRecord[] = [
  {
    id: 'log-101',
    userId: 'user-sarah',
    date: '2026-11-20',
    loginTime: '08:30 AM',
    logoutTime: undefined,
    hoursLogged: 7.5,
    status: 'active',
    ipAddress: '192.168.1.10',
    device: 'MacBook Pro 16" (Sonoma)',
    location: 'Headquarters - Building A'
  }
];
