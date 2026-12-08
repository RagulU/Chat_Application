import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import type {
  User,
  Group,
  Message,
  AccessRequest,
  AuditLogItem,
  UserRole,
  UserStatus,
  GroupType,
  ActiveView,
  MessageAttachment,
  LoginRecord,
  PortalMode,
  AdminTab,
  ThemeMode,
  ChatBackgroundConfig,
  CallSession,
  CallType,
  AuthSessionPayload,
  QrOnboardingRequestItem,
  DeviceLoginRequestItem,
  DeviceResetRequestItem,
  PendingDeletedMessage,
  LiveMessageNotification,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_GROUPS,
  INITIAL_MESSAGES,
  INITIAL_REQUESTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_LOGIN_RECORDS,
} from '../data/initialData';
import { chatApi, qrAuthApi, getAuthToken, setAuthToken } from '../services/api';

export const MAX_FILE_SIZE_BYTES = 1024 * 1024 * 1024; // 1 GB in bytes

const THEME_STORAGE_KEY = 'novahomo_theme_v1';
const BG_STORAGE_PREFIX = 'novahomo_chat_bg_v1_';
const SESSION_PORTAL_KEY = 'novahomo_portal_mode_v1';
const SESSION_ADMIN_TAB_KEY = 'novahomo_admin_tab_v1';
const SESSION_ACTIVE_GROUP_KEY = 'novahomo_active_group_v1';
const DEFAULT_BG_CONFIG: ChatBackgroundConfig = { mode: 'default', value: '', overlayOpacity: 0.35 };

const EMPTY_USER: User = INITIAL_USERS[0];

interface ChatContextType {
  // Authentication & Session
  isAuthenticated: boolean;
  isAuthChecking: boolean;
  currentUser: User;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  completeQrLoginSession: (session: AuthSessionPayload) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  isSecurityDeviceModalOpen: boolean;
  setIsSecurityDeviceModalOpen: (open: boolean) => void;

  // Theme & Background
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  chatBackground: ChatBackgroundConfig;
  updateChatBackground: (config: ChatBackgroundConfig) => Promise<void>;
  uploadChatBackgroundPhoto: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>;
  isChatBackgroundOpen: boolean;
  setIsChatBackgroundOpen: (open: boolean) => void;

  // Portal & Navigation
  portalMode: PortalMode;
  setPortalMode: (mode: PortalMode) => void;
  adminTab: AdminTab;
  setAdminTab: (tab: AdminTab) => void;

  // Data states
  users: User[];
  groups: Group[];
  messages: Message[];
  requests: AccessRequest[];
  auditLogs: AuditLogItem[];
  loginRecords: LoginRecord[];
  activeGroupId: string | null;
  activeGroup: Group | null;
  activeView: ActiveView;
  searchQuery: string;
  isSidebarOpen: boolean;
  isMemberInspectorOpen: boolean;
  isChatFullScreen: boolean;

  // Modal states
  isCreateGroupOpen: boolean;
  isManageMembersOpen: boolean;
  isInviteUserOpen: boolean;
  isDirectMessageModalOpen: boolean;
  selectedGroupForManage: Group | null;
  isPromoteModalOpen: boolean;
  userToPromote: User | null;
  isEditUserModalOpen: boolean;
  userToEdit: User | null;
  isDeleteUserModalOpen: boolean;
  userToDelete: User | null;
  isChangeProfilePicOpen: boolean;
  userForProfilePic: User | null;
  isChangePasswordOpen: boolean;
  isFirstLoginPasswordPrompt: boolean;
  profileUser: User | null;

  // Modal & UI setters
  setActiveGroupId: (id: string | null) => void;
  setActiveView: (view: ActiveView) => void;
  setSearchQuery: (query: string) => void;
  setIsSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setIsMemberInspectorOpen: (open: boolean) => void;
  setIsChatFullScreen: (full: boolean) => void;
  toggleChatFullScreen: () => void;
  setIsCreateGroupOpen: (open: boolean) => void;
  setIsManageMembersOpen: (open: boolean, group?: Group) => void;
  setIsInviteUserOpen: (open: boolean) => void;
  setIsDirectMessageModalOpen: (open: boolean) => void;
  setIsPromoteModalOpen: (open: boolean, user?: User | null) => void;
  setIsEditUserModalOpen: (open: boolean, user?: User | null) => void;
  setIsDeleteUserModalOpen: (open: boolean, user?: User | null) => void;
  setIsChangeProfilePicOpen: (open: boolean, user?: User | null) => void;
  setIsChangePasswordOpen: (open: boolean) => void;
  openUserProfile: (userOrId: User | string) => void;
  closeUserProfile: () => void;
  dismissFirstLoginPrompt: () => void;
  updateProfilePicture: (avatarUrl: string, userId?: string) => Promise<void>;

  // Permission helpers
  isAdmin: boolean;
  isTL: boolean;
  isSuperAdmin: boolean;
  isModerator: boolean;
  isGroupAdmin: (groupId: string, userId?: string) => boolean;
  canManageGroupMembers: (groupId: string) => boolean;
  canAccessGroup: (groupId: string) => boolean;
  isCurrentUserMember: (groupId: string) => boolean;
  isGroupCreatedByTL: (group: Group) => boolean;
  getGroupUnreadCount: (group: Group) => number;
  getGroupLastActivityMs: (group: Group) => number;
  totalUnreadCount: number;

  // Group actions (Admin only for creation)
  createGroup: (data: {
    name: string;
    description: string;
    type: GroupType;
    topic?: string;
    memberIds: string[];
    adminIds?: string[];
  }) => Promise<string>;
  updateGroup: (groupId: string, updates: Partial<Group>) => Promise<void>;
  deleteGroup: (groupId: string) => Promise<void>;
  addMembersToGroup: (groupId: string, memberIds: string[]) => Promise<void>;
  removeMemberFromGroup: (groupId: string, memberId: string) => Promise<void>;
  toggleGroupAdmin: (groupId: string, memberId: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;
  joinPublicGroup: (groupId: string) => Promise<void>;
  allowUserToPrivateGroup: (groupId: string, userId: string) => Promise<void>;

  // Direct Message & Admin Helpdesk
  startDirectMessage: (targetUserId: string) => Promise<string>;
  openAdminHelpdesk: () => void;

  // User & Member Administration actions (Admin Only)
  switchUser: (userId: string) => void;
  addNewUser: (data: {
    employeeId?: string;
    name: string;
    username: string;
    email: string;
    password?: string;
    department: string;
    role: 'intern' | 'employee' | 'tl';
    title: string;
    phone?: string;
    status?: UserStatus;
    shiftHours?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateUser: (userId: string, updates: Partial<User>) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole) => Promise<void>;
  promoteUser: (userId: string, newRole: UserRole, newTitle?: string, department?: string) => Promise<void>;
  updateUserStatus: (userId: string, status: UserStatus) => Promise<void>;
  deactivateUser: (userId: string) => Promise<void>;
  reactivateUser: (userId: string) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  // In-Portal Calling (Anyone can call anyone)
  activeCall: CallSession | null;
  callHistory: CallSession[];
  isCallDirectoryOpen: boolean;
  setIsCallDirectoryOpen: (open: boolean) => void;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isCameraOff: boolean;
  callMediaNotice: string | null;
  callError: string | null;
  callDurationSeconds: number;
  startCall: (targetUserOrId: User | string, callType?: CallType) => Promise<void>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => Promise<void>;
  endActiveCall: () => Promise<void>;
  dismissCallError: () => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  refreshCallHistory: () => Promise<void>;

  // HT Meet Video Conferencing
  isHtMeetOpen: boolean;
  htMeetTargetCode: string | null;
  htMeetDefaultTitle: string | null;
  htMeetGroupId: string | null;
  openHtMeet: (options?: { code?: string; title?: string; groupId?: string }) => void;
  closeHtMeet: () => void;

  // Login Hours & Calendar
  recordLogin: (userId: string) => void;

  // Messaging actions (File sharing up to 1GB, Emojis & Read Receipts)
  sendMessage: (groupId: string, content: string, attachments?: MessageAttachment[]) => Promise<void>;
  uploadAttachmentFile: (file: File) => Promise<{ success: boolean; attachment?: MessageAttachment; error?: string }>;
  markGroupMessagesAsRead: (groupId: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  messageToDelete: Message | null;
  pendingDeletes: PendingDeletedMessage[];
  requestDeleteMessage: (message: Message) => void;
  cancelDeleteMessage: () => void;
  confirmDeleteMessage: () => void;
  undoDeleteMessage: (messageId: string) => void;
  liveNotifications: LiveMessageNotification[];
  dismissLiveNotification: (notificationId: string) => void;
  openNotificationChat: (notification: LiveMessageNotification) => void;
  toggleReaction: (messageId: string, emoji: string) => Promise<void>;
  togglePinMessage: (messageId: string) => Promise<void>;

  // Access Requests & QR Security Approvals
  qrOnboardingRequests: QrOnboardingRequestItem[];
  deviceLoginRequests: DeviceLoginRequestItem[];
  deviceResetRequests: DeviceResetRequestItem[];
  totalPendingAdminRequestsCount: number;
  refreshQrAdminQueues: () => Promise<void>;
  approveQrOnboarding: (requestId: number) => Promise<string>;
  rejectQrOnboarding: (requestId: number, reason: string) => Promise<string>;
  approveDeviceLogin: (requestId: number, notes?: string) => Promise<string>;
  rejectDeviceLogin: (requestId: number, notes: string) => Promise<string>;
  approveDeviceReset: (resetId: number, notes?: string) => Promise<DeviceResetRequestItem>;
  rejectDeviceReset: (resetId: number, notes?: string) => Promise<string>;
  issueUserDeviceResetQr: (userId: string, notes?: string) => Promise<DeviceResetRequestItem>;
  requestGroupAccess: (groupId: string, note?: string) => Promise<void>;
  handleAccessRequest: (requestId: string, approved: boolean) => Promise<void>;

  // System
  resetToDefaultData: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

function parseChatBackground(raw?: string | null): ChatBackgroundConfig {
  if (!raw) return DEFAULT_BG_CONFIG;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.mode === 'string') {
      return {
        mode: parsed.mode,
        value: parsed.value || '',
        label: parsed.label,
        isDark: parsed.isDark,
        overlayOpacity: typeof parsed.overlayOpacity === 'number' ? parsed.overlayOpacity : 0.35,
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return DEFAULT_BG_CONFIG;
}

export const ChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Purge legacy auto-login localStorage keys so opening http://localhost:5173/ always requires login
  useEffect(() => {
    const legacyKeys = [
      'novahomo_chat_is_auth_v6_strict',
      'novahomo_chat_cur_user_v5',
      'novahomo_chat_portal_mode_v5',
      'novahomo_chat_users_v5',
      'novahomo_chat_groups_v5',
      'novahomo_chat_messages_v5',
      'novahomo_chat_requests_v5',
      'novahomo_chat_audit_v5',
      'novahomo_chat_login_records_v5',
      'novahomo_chat_admin_tab_v5',
      'novahomo_chat_active_group_v5',
    ];
    legacyKeys.forEach((k) => localStorage.removeItem(k));
  }, []);

  // Theme state (Light / Dark)
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
  }, []);

  // Auth state: strictly unauthenticated unless sessionStorage has a valid active token
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() => Boolean(getAuthToken()));
  const [currentUserId, setCurrentUserId] = useState<string>('');

  // Workspace data
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [messagesByGroup, setMessagesByGroup] = useState<Record<string, Message[]>>({});
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [qrOnboardingRequests, setQrOnboardingRequests] = useState<QrOnboardingRequestItem[]>([]);
  const [deviceLoginRequests, setDeviceLoginRequests] = useState<DeviceLoginRequestItem[]>([]);
  const [deviceResetRequests, setDeviceResetRequests] = useState<DeviceResetRequestItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loginRecords, setLoginRecords] = useState<LoginRecord[]>([]);

  // Navigation & UI states (restored from sessionStorage for seamless page refresh)
  const [portalMode, setPortalModeState] = useState<PortalMode>(() => {
    const saved = sessionStorage.getItem(SESSION_PORTAL_KEY);
    return saved === 'admin' ? 'admin' : 'user';
  });
  const [adminTab, setAdminTabState] = useState<AdminTab>(() => {
    const saved = sessionStorage.getItem(SESSION_ADMIN_TAB_KEY) as AdminTab | null;
    const validTabs: AdminTab[] = ['overview', 'calendar', 'members', 'groups', 'admin-chat', 'requests', 'audit'];
    return saved && validTabs.includes(saved) ? saved : 'members';
  });
  const [activeGroupId, setActiveGroupIdState] = useState<string | null>(() => {
    return sessionStorage.getItem(SESSION_ACTIVE_GROUP_KEY) || 'group-admin-helpdesk';
  });
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isMemberInspectorOpen, setIsMemberInspectorOpen] = useState(false);
  const [isChatFullScreen, setIsChatFullScreen] = useState(false);

  // Modal states
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpenState] = useState(false);
  const [selectedGroupForManage, setSelectedGroupForManage] = useState<Group | null>(null);
  const [isInviteUserOpen, setIsInviteUserOpen] = useState(false);
  const [isDirectMessageModalOpen, setIsDirectMessageModalOpen] = useState(false);
  const [isPromoteModalOpen, setIsPromoteModalOpenState] = useState(false);
  const [userToPromote, setUserToPromote] = useState<User | null>(null);
  const [isEditUserModalOpen, setIsEditUserModalOpenState] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [isDeleteUserModalOpen, setIsDeleteUserModalOpenState] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isChangeProfilePicOpen, setIsChangeProfilePicOpenState] = useState(false);
  const [userForProfilePic, setUserForProfilePic] = useState<User | null>(null);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isFirstLoginPasswordPrompt, setIsFirstLoginPasswordPrompt] = useState(false);
  const [isSecurityDeviceModalOpen, setIsSecurityDeviceModalOpen] = useState(false);
  const [isChatBackgroundOpen, setIsChatBackgroundOpen] = useState(false);
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<Message | null>(null);
  const [pendingDeletes, setPendingDeletes] = useState<PendingDeletedMessage[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<LiveMessageNotification[]>([]);

  // Calling state
  const [activeCall, setActiveCall] = useState<CallSession | null>(null);
  const [callHistory, setCallHistory] = useState<CallSession[]>([]);
  const [isCallDirectoryOpen, setIsCallDirectoryOpen] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [callMediaNotice, setCallMediaNotice] = useState<string | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [callDurationSeconds, setCallDurationSeconds] = useState(0);

  // HT Meet state
  const [isHtMeetOpen, setIsHtMeetOpen] = useState(false);
  const [htMeetTargetCode, setHtMeetTargetCode] = useState<string | null>(null);
  const [htMeetDefaultTitle, setHtMeetDefaultTitle] = useState<string | null>(null);
  const [htMeetGroupId, setHtMeetGroupId] = useState<string | null>(null);

  const openHtMeet = useCallback(
    (options?: { code?: string; title?: string; groupId?: string }) => {
      setHtMeetTargetCode(options?.code || null);
      setHtMeetDefaultTitle(options?.title || null);
      setHtMeetGroupId(options?.groupId || null);
      setIsHtMeetOpen(true);
    },
    []
  );

  const closeHtMeet = useCallback(() => {
    setIsHtMeetOpen(false);
    setHtMeetTargetCode(null);
    setHtMeetDefaultTitle(null);
    setHtMeetGroupId(null);
  }, []);

  const isSyncingRef = useRef(false);
  const activeCallRef = useRef<CallSession | null>(null);
  activeCallRef.current = activeCall;
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const appliedOfferCallIdRef = useRef<string | null>(null);
  const appliedAnswerCallIdRef = useRef<string | null>(null);
  const appliedCandidatesRef = useRef<Set<string>>(new Set());
  const dismissedCallIdsRef = useRef<Set<string>>(new Set());
  const currentUserIdRef = useRef<string>(currentUserId);
  currentUserIdRef.current = currentUserId;
  const usersRef = useRef<User[]>(users);
  usersRef.current = users;
  const groupsRef = useRef<Group[]>(groups);
  groupsRef.current = groups;
  const pendingDeleteTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pendingDeleteIdsRef = useRef<Set<string>>(new Set());
  const pendingDeletesRef = useRef<PendingDeletedMessage[]>([]);
  pendingDeletesRef.current = pendingDeletes;
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const hasBootstrappedSyncRef = useRef(false);
  const bootstrappedGroupIdsRef = useRef<Set<string>>(new Set());
  const notificationTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissLiveNotification = useCallback((notificationId: string) => {
    const timer = notificationTimersRef.current.get(notificationId);
    if (timer) {
      clearTimeout(timer);
      notificationTimersRef.current.delete(notificationId);
    }
    setLiveNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  }, []);

  const enqueueLiveNotification = useCallback(
    (payload: Omit<LiveMessageNotification, 'id' | 'receivedAt' | 'expiresAt'>) => {
      const now = Date.now();
      const id = `notif-${payload.messageId}-${now}`;
      const item: LiveMessageNotification = {
        ...payload,
        id,
        receivedAt: now,
        expiresAt: now + 5000,
      };
      setLiveNotifications((prev) => {
        if (prev.some((n) => n.messageId === payload.messageId)) return prev;
        return [item, ...prev].slice(0, 3);
      });
      const timer = setTimeout(() => {
        notificationTimersRef.current.delete(id);
        setLiveNotifications((prev) => prev.filter((n) => n.id !== id));
      }, 5000);
      notificationTimersRef.current.set(id, timer);
    },
    []
  );

  const resetNotificationAndUndoQueues = useCallback(() => {
    pendingDeleteTimersRef.current.forEach((timer) => clearTimeout(timer));
    pendingDeleteTimersRef.current.clear();
    pendingDeleteIdsRef.current.clear();
    setPendingDeletes([]);
    setMessageToDelete(null);

    notificationTimersRef.current.forEach((timer) => clearTimeout(timer));
    notificationTimersRef.current.clear();
    setLiveNotifications([]);
    seenMessageIdsRef.current.clear();
    bootstrappedGroupIdsRef.current.clear();
    hasBootstrappedSyncRef.current = false;
  }, []);

  const currentUser = useMemo(() => {
    return users.find((u) => u.id === currentUserId) || EMPTY_USER;
  }, [users, currentUserId]);

  const activeGroup = useMemo(() => {
    return groups.find((g) => g.id === activeGroupId) || null;
  }, [groups, activeGroupId]);

  const messages = useMemo(() => {
    return Object.values(messagesByGroup).flat();
  }, [messagesByGroup]);

  const isSuperAdmin = currentUser?.role === 'admin';
  const isTL = currentUser?.role === 'tl';
  const isAdmin = isSuperAdmin || isTL;
  const isModerator = currentUser?.role === 'moderator' || isAdmin;

  // Chat background derived from currentUser.chatBackground or localStorage fallback
  const [localBgFallback, setLocalBgFallback] = useState<ChatBackgroundConfig>(DEFAULT_BG_CONFIG);

  useEffect(() => {
    if (!currentUserId) return;
    const savedLocal = localStorage.getItem(BG_STORAGE_PREFIX + currentUserId);
    if (currentUser?.chatBackground) {
      setLocalBgFallback(parseChatBackground(currentUser.chatBackground));
    } else if (savedLocal) {
      setLocalBgFallback(parseChatBackground(savedLocal));
    } else {
      setLocalBgFallback(DEFAULT_BG_CONFIG);
    }
  }, [currentUserId, currentUser?.chatBackground]);

  const chatBackground = localBgFallback;

  // Sync workspace state from Spring Boot backend
  const syncWorkspace = useCallback(
    async (explicitGroupId?: string | null, forceRole?: UserRole) => {
      if (!getAuthToken() || isSyncingRef.current) return;
      isSyncingRef.current = true;
      try {
        const targetGroupId = explicitGroupId !== undefined ? explicitGroupId : activeGroupId;
        const [usersRes, groupsRes] = await Promise.all([
          chatApi.getUsers(),
          chatApi.getGroups(),
        ]);

        const latestUsers =
          usersRes.success && Array.isArray(usersRes.data) ? usersRes.data : usersRef.current;
        if (usersRes.success && Array.isArray(usersRes.data)) {
          setUsers(usersRes.data);
        }

        const latestGroups =
          groupsRes.success && Array.isArray(groupsRes.data) ? groupsRes.data : groupsRef.current;
        if (groupsRes.success && Array.isArray(groupsRes.data)) {
          setGroups(groupsRes.data);
          // Ensure activeGroupId points to a valid group
          if (
            groupsRes.data.length > 0 &&
            (!targetGroupId || !groupsRes.data.some((g) => g.id === targetGroupId))
          ) {
            const helpdesk = groupsRes.data.find((g) => g.isAdminHelpdesk) || groupsRes.data[0];
            setActiveGroupIdState(helpdesk.id);
          }
        }

        const selfId = currentUserIdRef.current;
        const selfUser = latestUsers.find((u) => u.id === selfId);
        const selfRole = forceRole || selfUser?.role || currentUser?.role;
        const selfCanSeeAll = selfRole === 'admin' || selfRole === 'tl';

        if (groupsRes.success && Array.isArray(groupsRes.data)) {
          if (!hasBootstrappedSyncRef.current) {
            groupsRes.data.forEach((g) => {
              if (g.lastMessageId) seenMessageIdsRef.current.add(g.lastMessageId);
            });
          } else {
            groupsRes.data.forEach((g) => {
              const lastId = g.lastMessageId;
              if (!lastId || seenMessageIdsRef.current.has(lastId) || pendingDeleteIdsRef.current.has(lastId)) {
                return;
              }
              seenMessageIdsRef.current.add(lastId);

              const hasGroupAccess =
                selfCanSeeAll ||
                Boolean(g.isAdminHelpdesk) ||
                g.type === 'public' ||
                (g.memberIds || []).includes(selfId);

              if (
                hasGroupAccess &&
                !g.lastMessageIsSystem &&
                g.lastMessageSenderId &&
                selfId &&
                g.lastMessageSenderId !== selfId
              ) {
                const senderObj = latestUsers.find((u) => u.id === g.lastMessageSenderId);
                enqueueLiveNotification({
                  messageId: lastId,
                  groupId: g.id,
                  groupName:
                    g.type === 'direct'
                      ? 'Direct Message'
                      : g.isAdminHelpdesk
                      ? 'Chat with Admin'
                      : `#${g.name}`,
                  groupType: g.type,
                  isAdminHelpdesk: g.isAdminHelpdesk,
                  senderId: g.lastMessageSenderId,
                  senderName: g.lastMessageSenderName || senderObj?.name || 'Team Member',
                  senderAvatar: senderObj?.avatar,
                  contentPreview: g.lastMessagePreview || 'Sent a new message',
                });
              }
            });
          }
        }

        if (targetGroupId) {
          const msgRes = await chatApi.getMessages(targetGroupId);
          if (msgRes.success && Array.isArray(msgRes.data)) {
            const visibleMsgs = msgRes.data.filter(
              (m) => !pendingDeleteIdsRef.current.has(m.id)
            );
            const alreadyBootstrappedGroup = bootstrappedGroupIdsRef.current.has(targetGroupId);

            if (!hasBootstrappedSyncRef.current || !alreadyBootstrappedGroup) {
              visibleMsgs.forEach((m) => seenMessageIdsRef.current.add(m.id));
              bootstrappedGroupIdsRef.current.add(targetGroupId);
            } else {
              const grp = latestGroups.find((g) => g.id === targetGroupId);
              visibleMsgs.forEach((m) => {
                if (seenMessageIdsRef.current.has(m.id)) return;
                seenMessageIdsRef.current.add(m.id);
                if (!m.isSystem && !m.id.startsWith('temp-') && m.senderId && selfId && m.senderId !== selfId) {
                  const senderObj = latestUsers.find((u) => u.id === m.senderId);
                  enqueueLiveNotification({
                    messageId: m.id,
                    groupId: targetGroupId,
                    groupName:
                      grp?.type === 'direct'
                        ? 'Direct Message'
                        : grp?.isAdminHelpdesk
                        ? 'Chat with Admin'
                        : `#${grp?.name || targetGroupId}`,
                    groupType: grp?.type || 'public',
                    isAdminHelpdesk: grp?.isAdminHelpdesk,
                    senderId: m.senderId,
                    senderName: senderObj?.name || 'Team Member',
                    senderAvatar: senderObj?.avatar,
                    contentPreview:
                      m.content?.trim() ||
                      (m.attachments && m.attachments.length > 0
                        ? `Sent ${m.attachments.length} attachment(s)`
                        : 'Sent a new message'),
                  });
                }
              });
            }

            setMessagesByGroup((prev) => ({
              ...prev,
              [targetGroupId]: visibleMsgs,
            }));
          }
        }

        if (groupsRes.success && Array.isArray(groupsRes.data)) {
          hasBootstrappedSyncRef.current = true;
        }

        const effectiveRole = forceRole || currentUser?.role;
        if (effectiveRole === 'admin' || effectiveRole === 'tl') {
          const [reqRes, auditRes, loginRecRes, qrOnboardRes, devLoginRes, devResetRes] =
            await Promise.all([
              chatApi.getRequests(),
              chatApi.getAuditLogs(),
              chatApi.getAllLoginRecords(),
              qrAuthApi.getPendingQrOnboardingRequests().catch(() => null),
              qrAuthApi.getDeviceLoginRequests().catch(() => null),
              qrAuthApi.getDeviceResetRequests().catch(() => null),
            ]);
          if (reqRes.success && Array.isArray(reqRes.data)) setRequests(reqRes.data);
          if (auditRes.success && Array.isArray(auditRes.data)) setAuditLogs(auditRes.data);
          if (loginRecRes.success && Array.isArray(loginRecRes.data)) setLoginRecords(loginRecRes.data);
          if (Array.isArray(qrOnboardRes)) setQrOnboardingRequests(qrOnboardRes);
          if (Array.isArray(devLoginRes)) setDeviceLoginRequests(devLoginRes);
          if (Array.isArray(devResetRes)) setDeviceResetRequests(devResetRes);
        }
      } catch {
        // Ignore transient network hiccups during polling
      } finally {
        isSyncingRef.current = false;
      }
    },
    [activeGroupId, currentUser?.role, enqueueLiveNotification]
  );

  // Restore session ONLY if sessionStorage has a valid token in this tab
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setIsAuthChecking(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const meRes = await chatApi.me();
        if (!cancelled && meRes.success && meRes.data) {
          const me = meRes.data;
          const canAccessAdminPortal = me.role === 'admin' || me.role === 'tl';
          const savedPortal = sessionStorage.getItem(SESSION_PORTAL_KEY) as PortalMode | null;
          const nextPortal: PortalMode =
            canAccessAdminPortal && savedPortal !== 'user'
              ? 'admin'
              : canAccessAdminPortal && savedPortal === 'user'
              ? 'user'
              : 'user';
          const savedGroup = sessionStorage.getItem(SESSION_ACTIVE_GROUP_KEY) || 'group-admin-helpdesk';

          resetNotificationAndUndoQueues();
          currentUserIdRef.current = me.id;
          setCurrentUserId(me.id);
          setUsers((prev) => (prev.some((u) => u.id === me.id) ? prev : [me]));
          setPortalModeState(nextPortal);
          setActiveGroupIdState(savedGroup);
          setIsAuthenticated(true);
          const meetParam = new URLSearchParams(window.location.search).get('meet');
          if (meetParam) {
            openHtMeet({ code: meetParam });
          }
          await syncWorkspace(savedGroup, me.role);
        } else if (!cancelled) {
          setAuthToken(null);
          setIsAuthenticated(false);
        }
      } catch {
        if (!cancelled) {
          setAuthToken(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (!cancelled) setIsAuthChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Real-time multi-port / multi-system sync polling
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      syncWorkspace();
    }, 1500);

    const handleFocus = () => {
      syncWorkspace();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isAuthenticated, syncWorkspace]);

  const cleanupCallResources = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);
    if (peerRef.current) {
      try {
        peerRef.current.close();
      } catch {
        // ignore close errors
      }
      peerRef.current = null;
    }
    setRemoteStream(null);
    appliedOfferCallIdRef.current = null;
    appliedAnswerCallIdRef.current = null;
    appliedCandidatesRef.current.clear();
    setIsMuted(false);
    setIsCameraOff(false);
    setCallMediaNotice(null);
    setCallDurationSeconds(0);
  }, []);

  const acquireCallMedia = useCallback(async (callType: CallType): Promise<MediaStream | null> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCallMediaNotice('Browser media devices unavailable — connected in silent portal call mode.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video',
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch {
      if (callType === 'video') {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          localStreamRef.current = audioOnly;
          setLocalStream(audioOnly);
          setIsCameraOff(true);
          setCallMediaNotice('Camera unavailable — continuing call with voice audio.');
          return audioOnly;
        } catch {
          // fall through to silent mode
        }
      }
      setCallMediaNotice('Microphone/camera unavailable — connected in silent portal call mode.');
      return null;
    }
  }, []);

  const createCallPeerConnection = useCallback(
    (callId: string, stream: MediaStream | null): RTCPeerConnection | null => {
      if (typeof RTCPeerConnection === 'undefined') return null;
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      if (stream) {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      }
      pc.ontrack = (event) => {
        const [streamOut] = event.streams;
        if (streamOut) {
          setRemoteStream(streamOut);
        }
      };
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          chatApi.sendCallSignal(callId, {
            candidate: JSON.stringify(event.candidate.toJSON()),
          });
        }
      };
      peerRef.current = pc;
      return pc;
    },
    []
  );

  const applyRemoteCandidates = useCallback(async (pc: RTCPeerConnection | null, candidates?: string[]) => {
    if (!pc || !pc.remoteDescription || !Array.isArray(candidates)) return;
    for (const raw of candidates) {
      if (!raw || appliedCandidatesRef.current.has(raw)) continue;
      appliedCandidatesRef.current.add(raw);
      try {
        const parsed = JSON.parse(raw) as RTCIceCandidateInit;
        await pc.addIceCandidate(new RTCIceCandidate(parsed));
      } catch {
        // ignore invalid/stale ICE candidates
      }
    }
  }, []);

  const refreshCallHistory = useCallback(async () => {
    if (!getAuthToken()) return;
    const res = await chatApi.getCallHistory();
    if (res.success && Array.isArray(res.data)) {
      setCallHistory(res.data);
    }
  }, []);

  // Poll active call status & WebRTC signaling
  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return;
    let cancelled = false;

    const pollCalls = async () => {
      if (!getAuthToken() || cancelled) return;
      try {
        const res = await chatApi.getActiveCall();
        if (cancelled || !res.success) return;
        const call = res.data || null;
        const current = activeCallRef.current;

        if (!call) {
          if (current && (current.status === 'RINGING' || current.status === 'ACTIVE')) {
            cleanupCallResources();
            setActiveCall(null);
          }
          return;
        }

        if (dismissedCallIdsRef.current.has(call.id)) {
          return;
        }

        if (call.status === 'ENDED' || call.status === 'REJECTED' || call.status === 'MISSED') {
          if (current && current.id === call.id) {
            setActiveCall(call);
            cleanupCallResources();
            setTimeout(() => {
              dismissedCallIdsRef.current.add(call.id);
              setActiveCall((prev) => (prev?.id === call.id ? null : prev));
            }, 1800);
          }
          return;
        }

        setActiveCall(call);

        if (call.status === 'ACTIVE') {
          const isCaller = call.callerId === currentUserId;
          const pc = peerRef.current;
          if (isCaller && pc) {
            if (call.answerSdp && appliedAnswerCallIdRef.current !== call.id) {
              try {
                await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(call.answerSdp)));
                appliedAnswerCallIdRef.current = call.id;
              } catch {
                // ignore duplicate SDP state
              }
            }
            await applyRemoteCandidates(pc, call.calleeIceCandidates);
          } else if (!isCaller && pc) {
            if (call.offerSdp && appliedOfferCallIdRef.current !== call.id) {
              try {
                await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(call.offerSdp)));
                appliedOfferCallIdRef.current = call.id;
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                await chatApi.sendCallSignal(call.id, { answerSdp: JSON.stringify(answer) });
              } catch {
                // ignore duplicate SDP state
              }
            }
            await applyRemoteCandidates(pc, call.callerIceCandidates);
          }
        }
      } catch {
        // ignore transient polling failure
      }
    };

    pollCalls();
    const timer = setInterval(pollCalls, activeCall ? 800 : 1400);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isAuthenticated, currentUserId, activeCall?.id, activeCall?.status, cleanupCallResources, applyRemoteCandidates]);

  // Live call duration counter while call is ACTIVE
  useEffect(() => {
    if (!activeCall || activeCall.status !== 'ACTIVE') {
      setCallDurationSeconds(0);
      return;
    }
    const baseMs = activeCall.answeredAt ? Date.parse(activeCall.answeredAt) : Date.now();
    const updateTick = () => {
      const startMs = Number.isFinite(baseMs) ? baseMs : Date.now();
      setCallDurationSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [activeCall?.id, activeCall?.status, activeCall?.answeredAt]);

  const startCall = useCallback(
    async (targetUserOrId: User | string, callType: CallType = 'audio') => {
      const targetUser =
        typeof targetUserOrId === 'string'
          ? users.find((u) => u.id === targetUserOrId)
          : targetUserOrId;
      if (!targetUser || targetUser.id === currentUserId) return;

      cleanupCallResources();
      setCallError(null);
      setIsCallDirectoryOpen(false);

      const stream = await acquireCallMedia(callType);
      const res = await chatApi.initiateCall(targetUser.id, callType);
      if (!res.success || !res.data) {
        cleanupCallResources();
        setCallError(res.error || 'Unable to start call.');
        return;
      }

      const createdCall = res.data;
      dismissedCallIdsRef.current.delete(createdCall.id);
      setActiveCall(createdCall);

      const pc = createCallPeerConnection(createdCall.id, stream);
      if (pc) {
        try {
          if (!stream) {
            pc.addTransceiver('audio', { direction: 'recvonly' });
            if (callType === 'video') {
              pc.addTransceiver('video', { direction: 'recvonly' });
            }
          }
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await chatApi.sendCallSignal(createdCall.id, {
            offerSdp: JSON.stringify(offer),
          });
        } catch {
          // signaling will continue without WebRTC tracks
        }
      }
      refreshCallHistory();
    },
    [users, currentUserId, cleanupCallResources, acquireCallMedia, createCallPeerConnection, refreshCallHistory]
  );

  const acceptIncomingCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || call.status !== 'RINGING') return;
    setCallError(null);

    const stream = await acquireCallMedia(call.callType);
    const pc = createCallPeerConnection(call.id, stream);
    let answerSdpStr: string | undefined;

    if (pc && call.offerSdp) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(call.offerSdp)));
        appliedOfferCallIdRef.current = call.id;
        await applyRemoteCandidates(pc, call.callerIceCandidates);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        answerSdpStr = JSON.stringify(answer);
      } catch {
        // fallback without SDP answer if offer couldn't be parsed
      }
    }

    const res = await chatApi.acceptCall(call.id, answerSdpStr);
    if (res.success && res.data) {
      setActiveCall(res.data);
    } else {
      cleanupCallResources();
      setActiveCall(null);
      setCallError(res.error || 'Call could not be answered.');
    }
    refreshCallHistory();
  }, [acquireCallMedia, createCallPeerConnection, applyRemoteCandidates, cleanupCallResources, refreshCallHistory]);

  const rejectIncomingCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call) return;
    dismissedCallIdsRef.current.add(call.id);
    cleanupCallResources();
    setActiveCall(null);
    await chatApi.rejectCall(call.id);
    refreshCallHistory();
  }, [cleanupCallResources, refreshCallHistory]);

  const endActiveCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call) return;
    dismissedCallIdsRef.current.add(call.id);
    cleanupCallResources();
    setActiveCall(null);
    await chatApi.endCall(call.id);
    refreshCallHistory();
  }, [cleanupCallResources, refreshCallHistory]);

  const dismissCallError = useCallback(() => {
    setCallError(null);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setIsCameraOff((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  // Load messages immediately whenever activeGroupId changes
  useEffect(() => {
    if (!isAuthenticated || !activeGroupId) return;
    chatApi.getMessages(activeGroupId).then((res) => {
      if (res.success && Array.isArray(res.data)) {
        const visibleMsgs = res.data.filter((m) => !pendingDeleteIdsRef.current.has(m.id));
        visibleMsgs.forEach((m) => seenMessageIdsRef.current.add(m.id));
        bootstrappedGroupIdsRef.current.add(activeGroupId);
        setMessagesByGroup((prev) => ({
          ...prev,
          [activeGroupId]: visibleMsgs,
        }));
      }
    });
  }, [isAuthenticated, activeGroupId]);

  const activateUserSession = async (token: string, user: User) => {
    const nextPortal: PortalMode = user.role === 'admin' || user.role === 'tl' ? 'admin' : 'user';
    resetNotificationAndUndoQueues();
    setAuthToken(token);
    currentUserIdRef.current = user.id;
    setCurrentUserId(user.id);
    setUsers((prev) => {
      const others = prev.filter((u) => u.id !== user.id);
      return [user, ...others];
    });
    setPortalModeState(nextPortal);
    setAdminTabState('members');
    setActiveGroupIdState('group-admin-helpdesk');
    sessionStorage.setItem(SESSION_PORTAL_KEY, nextPortal);
    sessionStorage.setItem(SESSION_ADMIN_TAB_KEY, 'members');
    sessionStorage.setItem(SESSION_ACTIVE_GROUP_KEY, 'group-admin-helpdesk');
    setIsAuthenticated(true);
    const meetParam = new URLSearchParams(window.location.search).get('meet');
    if (meetParam) {
      openHtMeet({ code: meetParam });
    }

    if (!user.passwordChanged && user.role !== 'admin') {
      setIsFirstLoginPasswordPrompt(true);
      setIsChangePasswordOpen(true);
    } else {
      setIsFirstLoginPasswordPrompt(false);
    }

    await syncWorkspace('group-admin-helpdesk', user.role);
  };

  // Authentication Login
  const login = async (identifier: string, password = '') => {
    const cleanId = identifier.trim();
    const cleanPass = password.trim();

    try {
      const res = await chatApi.login(cleanId, cleanPass);
      if (!res.success || !res.data) {
        return {
          success: false,
          error: res.error || 'Authentication failed. Check your credentials.',
        };
      }

      await activateUserSession(res.data.token, res.data.user);
      return { success: true };
    } catch {
      return {
        success: false,
        error: 'Unable to reach authentication server. Ensure backend service is running.',
      };
    }
  };

  const completeQrLoginSession = async (session: AuthSessionPayload) => {
    const token = session.token || session.accessToken;
    if (!token || !session.user) {
      throw new Error('Invalid authentication session returned by server.');
    }
    await activateUserSession(token, session.user);
  };

  const logout = async () => {
    try {
      const pendingIds = Array.from(pendingDeleteIdsRef.current).filter((id) => !id.startsWith('temp-'));
      if (getAuthToken() && pendingIds.length > 0) {
        await Promise.allSettled(pendingIds.map((id) => chatApi.deleteMessage(id)));
      }
      if (getAuthToken()) {
        await chatApi.logout();
      }
    } catch {
      // ignore
    } finally {
      resetNotificationAndUndoQueues();
      if (activeCallRef.current) {
        try {
          await chatApi.endCall(activeCallRef.current.id);
        } catch {
          // ignore
        }
      }
      cleanupCallResources();
      setActiveCall(null);
      setIsCallDirectoryOpen(false);
      setAuthToken(null);
      sessionStorage.removeItem(SESSION_PORTAL_KEY);
      sessionStorage.removeItem(SESSION_ADMIN_TAB_KEY);
      sessionStorage.removeItem(SESSION_ACTIVE_GROUP_KEY);
      setIsAuthenticated(false);
      setCurrentUserId('');
      setPortalModeState('user');
      setIsFirstLoginPasswordPrompt(false);
      setIsChangePasswordOpen(false);
      setIsSecurityDeviceModalOpen(false);
      setIsChatBackgroundOpen(false);
      setIsChatFullScreen(false);
      closeHtMeet();
      setProfileUser(null);
      setQrOnboardingRequests([]);
      setDeviceLoginRequests([]);
      setDeviceResetRequests([]);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const res = await chatApi.changePassword(currentPassword, newPassword);
    if (!res.success || !res.data) {
      return { success: false, error: res.error || 'Failed to change password.' };
    }
    const updatedUser = res.data;
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    setIsFirstLoginPasswordPrompt(false);
    setIsChangePasswordOpen(false);
    await syncWorkspace();
    return { success: true };
  };

  const dismissFirstLoginPrompt = () => {
    setIsFirstLoginPasswordPrompt(false);
    setIsChangePasswordOpen(false);
  };

  const updateChatBackground = async (config: ChatBackgroundConfig) => {
    setLocalBgFallback(config);
    if (!currentUser?.id) return;
    const serialized = JSON.stringify(config);
    localStorage.setItem(BG_STORAGE_PREFIX + currentUser.id, serialized);
    try {
      const res = await chatApi.updateChatBackground(currentUser.id, serialized);
      if (res.success && res.data) {
        setUsers((prev) => prev.map((u) => (u.id === res.data!.id ? res.data! : u)));
      }
    } catch {
      // localStorage fallback already saved
    }
  };

  const uploadChatBackgroundPhoto = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      return { success: false, error: 'Please select a valid image file (PNG, JPG, WEBP).' };
    }
    if (file.size > 20 * 1024 * 1024) {
      return { success: false, error: 'Background image must be under 20 MB.' };
    }

    try {
      const res = await chatApi.uploadFile(file);
      if (res.success && res.data?.url) {
        return { success: true, url: res.data.url };
      }
    } catch {
      // fallback to FileReader DataURL below
    }

    return new Promise<{ success: boolean; url?: string; error?: string }>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve({ success: true, url: reader.result });
        } else {
          resolve({ success: false, error: 'Failed to read image file.' });
        }
      };
      reader.onerror = () => resolve({ success: false, error: 'Failed to read image file.' });
      reader.readAsDataURL(file);
    });
  };

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const toggleChatFullScreen = useCallback(() => {
    setIsChatFullScreen((prev) => !prev);
  }, []);

  const setPortalMode = (mode: PortalMode) => {
    setPortalModeState(mode);
    sessionStorage.setItem(SESSION_PORTAL_KEY, mode);
    setIsChatFullScreen(false);
    if (mode === 'user') {
      setActiveView('chat');
    }
  };

  const setAdminTab = (tab: AdminTab) => {
    setAdminTabState(tab);
    sessionStorage.setItem(SESSION_ADMIN_TAB_KEY, tab);
    if (tab !== 'admin-chat') {
      setIsChatFullScreen(false);
    }
  };

  const setActiveGroupId = (id: string | null) => {
    setActiveGroupIdState(id);
    if (id) {
      sessionStorage.setItem(SESSION_ACTIVE_GROUP_KEY, id);
      setActiveView('chat');
    }
  };

  const openUserProfile = useCallback(
    (userOrId: User | string) => {
      if (typeof userOrId === 'string') {
        const found = users.find((u) => u.id === userOrId);
        if (found) setProfileUser(found);
      } else {
        const latest = users.find((u) => u.id === userOrId.id) || userOrId;
        setProfileUser(latest);
      }
    },
    [users]
  );

  const closeUserProfile = useCallback(() => {
    setProfileUser(null);
  }, []);

  const setIsManageMembersOpen = (open: boolean, group?: Group) => {
    if (open) {
      setSelectedGroupForManage(group || activeGroup);
    } else {
      setSelectedGroupForManage(null);
    }
    setIsManageMembersOpenState(open);
  };

  const setIsPromoteModalOpen = (open: boolean, user: User | null = null) => {
    setUserToPromote(user);
    setIsPromoteModalOpenState(open);
  };

  const setIsEditUserModalOpen = (open: boolean, user: User | null = null) => {
    setUserToEdit(user);
    setIsEditUserModalOpenState(open);
  };

  const setIsDeleteUserModalOpen = (open: boolean, user: User | null = null) => {
    setUserToDelete(user);
    setIsDeleteUserModalOpenState(open);
  };

  const setIsChangeProfilePicOpen = (open: boolean, user: User | null = null) => {
    setUserForProfilePic(user || currentUser);
    setIsChangeProfilePicOpenState(open);
  };

  const updateProfilePicture = async (avatarUrl: string, userId?: string) => {
    const targetId = userId || currentUser.id;
    if (targetId !== currentUser.id && !isAdmin) return;

    const res = await chatApi.updateAvatarUrl(targetId, avatarUrl);
    if (res.success && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === targetId ? res.data! : u)));
    }
    setIsChangeProfilePicOpenState(false);
    await syncWorkspace();
  };

  const isGroupAdmin = (groupId: string, userId = currentUser.id) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return false;
    const targetUser = users.find((u) => u.id === userId);
    if (targetUser?.role === 'admin' || targetUser?.role === 'tl') return true;
    return group.adminIds.includes(userId);
  };

  const canManageGroupMembers = (groupId: string) => {
    if (isAdmin) return true;
    return isGroupAdmin(groupId, currentUser.id);
  };

  const isCurrentUserMember = (groupId: string) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return false;
    return group.memberIds.includes(currentUser.id);
  };

  const canAccessGroup = (groupId: string) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return false;
    if (isAdmin) return true;
    if (group.isAdminHelpdesk) return true;
    if (group.type === 'public') return true;
    return group.memberIds.includes(currentUser.id);
  };

  const isGroupCreatedByTL = useCallback(
    (group: Group) => {
      if (group.createdByRole === 'tl') return true;
      const creator = users.find((u) => u.id === group.createdById);
      return creator?.role === 'tl';
    },
    [users]
  );

  const getGroupUnreadCount = useCallback(
    (group: Group) => {
      const localMsgs = messagesByGroup[group.id];
      const isCurrentlyViewed =
        activeGroupId === group.id &&
        (portalMode === 'user' || (portalMode === 'admin' && adminTab === 'admin-chat'));
      if (isCurrentlyViewed && Array.isArray(localMsgs)) {
        return localMsgs.filter(
          (m) =>
            !m.isSystem &&
            !m.id.startsWith('temp-') &&
            m.senderId !== currentUserId &&
            !(m.readBy || []).includes(currentUserId)
        ).length;
      }
      if (typeof group.unreadCount === 'number') {
        return group.unreadCount;
      }
      if (Array.isArray(localMsgs)) {
        return localMsgs.filter(
          (m) =>
            !m.isSystem &&
            !m.id.startsWith('temp-') &&
            m.senderId !== currentUserId &&
            !(m.readBy || []).includes(currentUserId)
        ).length;
      }
      return 0;
    },
    [messagesByGroup, activeGroupId, portalMode, adminTab, currentUserId]
  );

  const getGroupLastActivityMs = useCallback(
    (group: Group) => {
      const parseTime = (iso?: string) => {
        if (!iso) return 0;
        const t = Date.parse(iso);
        return Number.isFinite(t) ? t : 0;
      };
      let latest = Math.max(parseTime(group.lastMessageAt), parseTime(group.createdAt));
      const localMsgs = messagesByGroup[group.id];
      if (Array.isArray(localMsgs) && localMsgs.length > 0) {
        const lastLocal = localMsgs[localMsgs.length - 1];
        latest = Math.max(latest, parseTime(lastLocal?.createdAt));
      }
      return latest;
    },
    [messagesByGroup]
  );

  const totalUnreadCount = useMemo(() => {
    return groups.reduce((sum, g) => {
      const accessible =
        isAdmin || g.isAdminHelpdesk || g.type === 'public' || g.memberIds.includes(currentUserId);
      if (!accessible) return sum;
      return sum + getGroupUnreadCount(g);
    }, 0);
  }, [groups, isAdmin, currentUserId, getGroupUnreadCount]);

  // Group Management (Admin & TL)
  const createGroup = async ({
    name,
    description,
    type,
    topic,
    memberIds,
    adminIds = [],
  }: {
    name: string;
    description: string;
    type: GroupType;
    topic?: string;
    memberIds: string[];
    adminIds?: string[];
  }) => {
    if (!isAdmin) {
      throw new Error('Permission Denied: Only Administrators or Team Leaders can create group channels.');
    }

    const res = await chatApi.createGroup({
      name,
      description,
      type,
      topic,
      memberIds,
      adminIds,
    });

    if (!res.success || !res.data) {
      throw new Error(res.error || 'Failed to create group');
    }

    const created = res.data;
    setGroups((prev) => [created, ...prev.filter((g) => g.id !== created.id)]);
    setActiveGroupId(created.id);
    setIsCreateGroupOpen(false);
    await syncWorkspace(created.id);
    return created.id;
  };

  const updateGroup = async (groupId: string, updates: Partial<Group>) => {
    const res = await chatApi.updateGroup(groupId, {
      topic: updates.topic,
      description: updates.description,
    });
    if (res.success && res.data) {
      setGroups((prev) => prev.map((g) => (g.id === groupId ? res.data! : g)));
    }
    await syncWorkspace();
  };

  const deleteGroup = async (groupId: string) => {
    const res = await chatApi.deleteGroup(groupId);
    if (res.success) {
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      setMessagesByGroup((prev) => {
        const copy = { ...prev };
        delete copy[groupId];
        return copy;
      });
      if (activeGroupId === groupId) {
        setActiveGroupId('group-admin-helpdesk');
      }
      await syncWorkspace();
    }
  };

  const addMembersToGroup = async (groupId: string, memberIdsToAdd: string[]) => {
    for (const userId of memberIdsToAdd) {
      await chatApi.addMemberToGroup(groupId, userId);
    }
    await syncWorkspace(groupId);
  };

  const allowUserToPrivateGroup = async (groupId: string, userId: string) => {
    await addMembersToGroup(groupId, [userId]);
  };

  const removeMemberFromGroup = async (groupId: string, memberIdToRemove: string) => {
    await chatApi.removeMemberFromGroup(groupId, memberIdToRemove);
    await syncWorkspace(groupId);
  };

  const toggleGroupAdmin = async (groupId: string, memberId: string) => {
    await chatApi.toggleGroupAdmin(groupId, memberId);
    await syncWorkspace(groupId);
  };

  const leaveGroup = async (groupId: string) => {
    await chatApi.leaveGroup(groupId);
    setActiveGroupId('group-general');
    await syncWorkspace('group-general');
  };

  const joinPublicGroup = async (groupId: string) => {
    const res = await chatApi.joinPublicGroup(groupId);
    if (res.success && res.data) {
      setGroups((prev) => prev.map((g) => (g.id === groupId ? res.data! : g)));
    }
    await syncWorkspace(groupId);
  };

  // Direct Message handling
  const startDirectMessage = async (targetUserId: string): Promise<string> => {
    const res = await chatApi.startDirectMessage(targetUserId);
    if (res.success && res.data) {
      const dm = res.data;
      setGroups((prev) => (prev.some((g) => g.id === dm.id) ? prev : [dm, ...prev]));
      setActiveGroupId(dm.id);
      setIsDirectMessageModalOpen(false);
      await syncWorkspace(dm.id);
      return dm.id;
    }
    setIsDirectMessageModalOpen(false);
    return 'group-general';
  };

  const openAdminHelpdesk = () => {
    setActiveGroupId('group-admin-helpdesk');
    setActiveView('chat');
  };

  const switchUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (target) {
      setCurrentUserId(userId);
      if (target.role !== 'admin' && target.role !== 'tl' && portalMode === 'admin') {
        setPortalMode('user');
      }
    }
  };

  const addNewUser = async ({
    employeeId,
    name,
    username,
    email,
    password,
    department,
    role,
    title,
    phone,
    shiftHours = '09:00 AM - 05:30 PM',
  }: {
    employeeId?: string;
    name: string;
    username: string;
    email: string;
    password?: string;
    department: string;
    role: 'intern' | 'employee' | 'tl';
    title: string;
    phone?: string;
    status?: UserStatus;
    shiftHours?: string;
  }) => {
    if (!isAdmin) {
      return { success: false, error: 'Unauthorized: Only Admin or Team Leader can create users.' };
    }

    const res = await chatApi.createUser({
      employeeId: employeeId?.trim() || undefined,
      name: name.trim(),
      username: username.trim().toLowerCase().replace(/[@\s]/g, ''),
      email: email.trim().toLowerCase(),
      password: password || 'password123',
      department,
      role,
      title: title.trim(),
      phone: phone?.trim() || undefined,
      shiftHours,
    });

    if (!res.success) {
      return { success: false, error: res.error || 'Failed to provision user.' };
    }

    setIsInviteUserOpen(false);
    await syncWorkspace();
    return { success: true };
  };

  const updateUser = async (userId: string, updates: Partial<User>) => {
    if (!isAdmin && userId !== currentUser.id) return;
    const res = await chatApi.updateUser(userId, updates);
    if (res.success && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data! : u)));
    }
    setIsEditUserModalOpenState(false);
    await syncWorkspace();
  };

  const promoteUser = async (userId: string, newRole: UserRole, newTitle?: string, department?: string) => {
    if (!isAdmin) return;
    const res = await chatApi.promoteUser(userId, {
      role: newRole,
      title: newTitle,
      department,
    });
    if (res.success && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data! : u)));
      const target = res.data;
      await chatApi.sendMessage(
        'group-admin-helpdesk',
        `🎉 CONGRATULATIONS @${target.username || target.name}! You have been officially promoted to ${newRole.toUpperCase()} (${target.title}). Your elevated permissions are now effective.`
      );
    }
    setIsPromoteModalOpenState(false);
    await syncWorkspace();
  };

  const updateUserRole = async (userId: string, newRole: UserRole) => {
    await promoteUser(userId, newRole);
  };

  const updateUserStatus = async (userId: string, newStatus: UserStatus) => {
    const res = await chatApi.updateUserStatus(userId, newStatus);
    if (res.success && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data! : u)));
    }
    await syncWorkspace();
  };

  const deactivateUser = async (userId: string) => {
    await updateUserStatus(userId, 'suspended');
  };

  const reactivateUser = async (userId: string) => {
    await updateUserStatus(userId, 'active');
  };

  const deleteUser = async (userId: string) => {
    if (!isAdmin) return;
    if (userId === currentUser.id) {
      alert('Action prohibited: You cannot delete your own Administrator account.');
      return;
    }
    const res = await chatApi.deleteUser(userId);
    if (res.success) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    }
    setIsDeleteUserModalOpenState(false);
    await syncWorkspace();
  };

  const recordLogin = () => {
    // Login records are persisted automatically by backend /api/auth/login
  };

  // Messaging (File sharing up to 1GB, Emojis & Read Receipts)
  const uploadAttachmentFile = async (file: File) => {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return { success: false, error: 'File exceeds the 1GB limit.' };
    }
    const res = await chatApi.uploadFile(file);
    if (res.success && res.data) {
      return { success: true, attachment: res.data };
    }
    return { success: false, error: res.error || 'Failed to upload file.' };
  };

  const sendMessage = async (groupId: string, content: string, attachments?: MessageAttachment[]) => {
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: Message = {
      id: tempId,
      groupId,
      senderId: currentUser.id,
      content: content.trim(),
      createdAt: new Date().toISOString(),
      reactions: {},
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
      readBy: [],
    };

    const nowIso = new Date().toISOString();
    setMessagesByGroup((prev) => ({
      ...prev,
      [groupId]: [...(prev[groupId] || []), optimisticMsg],
    }));
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, lastMessageAt: nowIso, lastMessagePreview: content.trim() } : g))
    );

    const res = await chatApi.sendMessage(groupId, content.trim(), attachments);
    if (res.success && res.data) {
      const saved = res.data;
      seenMessageIdsRef.current.add(saved.id);
      setMessagesByGroup((prev) => ({
        ...prev,
        [groupId]: (prev[groupId] || []).map((m) => (m.id === tempId ? saved : m)),
      }));
    } else {
      setMessagesByGroup((prev) => ({
        ...prev,
        [groupId]: (prev[groupId] || []).filter((m) => m.id !== tempId),
      }));
    }
  };

  const markGroupMessagesAsRead = useCallback(
    async (groupId: string) => {
      if (!isAuthenticated || !currentUserId || !groupId) return;
      const list = messagesByGroup[groupId] || [];
      const hasUnread = list.some(
        (m) =>
          !m.isSystem &&
          !m.id.startsWith('temp-') &&
          m.senderId !== currentUserId &&
          !(m.readBy || []).includes(currentUserId)
      );
      if (!hasUnread) return;

      // Optimistic local mark
      setMessagesByGroup((prev) => ({
        ...prev,
        [groupId]: (prev[groupId] || []).map((m) => {
          if (m.isSystem || m.senderId === currentUserId) return m;
          const existingReads = m.readBy || [];
          if (existingReads.includes(currentUserId)) return m;
          return { ...m, readBy: [...existingReads, currentUserId] };
        }),
      }));
      setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, unreadCount: 0 } : g)));

      await chatApi.markGroupAsRead(groupId);
    },
    [isAuthenticated, currentUserId, messagesByGroup]
  );

  // Ensure pending undo deletes commit on page unload so confirmed deletions persist across refreshes
  useEffect(() => {
    const handleBeforeUnload = () => {
      const token = getAuthToken();
      if (!token || pendingDeleteIdsRef.current.size === 0) return;
      Array.from(pendingDeleteIdsRef.current)
        .filter((id) => !id.startsWith('temp-'))
        .forEach((id) => {
          try {
            fetch(`/api/messages/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
              keepalive: true,
            });
          } catch {
            // ignore
          }
        });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const commitPendingDelete = useCallback(async (messageId: string) => {
    const existingTimer = pendingDeleteTimersRef.current.get(messageId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      pendingDeleteTimersRef.current.delete(messageId);
    }
    setPendingDeletes((prev) => prev.filter((item) => item.message.id !== messageId));

    if (!messageId.startsWith('temp-') && getAuthToken()) {
      await chatApi.deleteMessage(messageId);
    }
    pendingDeleteIdsRef.current.delete(messageId);
  }, []);

  const requestDeleteMessage = useCallback((message: Message) => {
    setMessageToDelete(message);
  }, []);

  const cancelDeleteMessage = useCallback(() => {
    setMessageToDelete(null);
  }, []);

  const confirmDeleteMessage = useCallback(() => {
    const target = messageToDelete;
    if (!target) return;
    setMessageToDelete(null);

    pendingDeleteIdsRef.current.add(target.id);
    setMessagesByGroup((prev) => {
      const updated: Record<string, Message[]> = {};
      for (const [gid, list] of Object.entries(prev)) {
        updated[gid] = list.filter((m) => m.id !== target.id);
      }
      return updated;
    });

    const existingTimer = pendingDeleteTimersRef.current.get(target.id);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(() => {
      commitPendingDelete(target.id);
    }, 5000);
    pendingDeleteTimersRef.current.set(target.id, timer);

    const expiresAt = Date.now() + 5000;
    setPendingDeletes((prev) => [
      ...prev.filter((item) => item.message.id !== target.id),
      { message: target, expiresAt },
    ]);
  }, [messageToDelete, commitPendingDelete]);

  const undoDeleteMessage = useCallback((messageId: string) => {
    const existingTimer = pendingDeleteTimersRef.current.get(messageId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      pendingDeleteTimersRef.current.delete(messageId);
    }
    pendingDeleteIdsRef.current.delete(messageId);

    const entry = pendingDeletesRef.current.find((item) => item.message.id === messageId);
    setPendingDeletes((prev) => prev.filter((item) => item.message.id !== messageId));

    if (entry) {
      const restored = entry.message;
      setMessagesByGroup((prev) => {
        const list = prev[restored.groupId] || [];
        if (list.some((m) => m.id === restored.id)) return prev;
        const merged = [...list, restored].sort(
          (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
        );
        return {
          ...prev,
          [restored.groupId]: merged,
        };
      });
    }
  }, []);

  const deleteMessage = async (messageId: string) => {
    const res = await chatApi.deleteMessage(messageId);
    if (res.success) {
      setMessagesByGroup((prev) => {
        const updated: Record<string, Message[]> = {};
        for (const [gid, list] of Object.entries(prev)) {
          updated[gid] = list.filter((m) => m.id !== messageId);
        }
        return updated;
      });
    }
  };

  const openNotificationChat = useCallback(
    (notification: LiveMessageNotification) => {
      dismissLiveNotification(notification.id);
      setActiveGroupId(notification.groupId);
      setIsSidebarOpen(false);
      if (portalMode === 'admin') {
        setAdminTab('admin-chat');
      } else {
        setActiveView('chat');
      }
    },
    [dismissLiveNotification, portalMode]
  );

  const toggleReaction = async (messageId: string, emoji: string) => {
    const res = await chatApi.toggleReaction(messageId, emoji);
    if (res.success && res.data) {
      const updatedMsg = res.data;
      setMessagesByGroup((prev) => ({
        ...prev,
        [updatedMsg.groupId]: (prev[updatedMsg.groupId] || []).map((m) =>
          m.id === messageId ? updatedMsg : m
        ),
      }));
    }
  };

  const togglePinMessage = async (messageId: string) => {
    const res = await chatApi.togglePinMessage(messageId);
    if (res.success && res.data) {
      const updatedMsg = res.data;
      setMessagesByGroup((prev) => ({
        ...prev,
        [updatedMsg.groupId]: (prev[updatedMsg.groupId] || []).map((m) =>
          m.id === messageId ? updatedMsg : m
        ),
      }));
    }
  };

  // Access Requests
  const requestGroupAccess = async (groupId: string, note?: string) => {
    const group = groups.find((g) => g.id === groupId);
    const res = await chatApi.submitRequest(
      groupId,
      note || `Requested access to private channel #${group?.name || groupId}`
    );
    if (res.success && res.data) {
      setRequests((prev) => [res.data!, ...prev]);
    }
  };

  const handleAccessRequest = async (requestId: string, approved: boolean) => {
    const res = await chatApi.handleRequest(requestId, approved);
    if (res.success && res.data) {
      setRequests((prev) => prev.map((r) => (r.id === requestId ? res.data! : r)));
    }
    await syncWorkspace();
  };

  const refreshQrAdminQueues = useCallback(async () => {
    if (!isAdmin) return;
    const [qrOnboardRes, devLoginRes, devResetRes] = await Promise.all([
      qrAuthApi.getPendingQrOnboardingRequests(),
      qrAuthApi.getDeviceLoginRequests(),
      qrAuthApi.getDeviceResetRequests(),
    ]);
    setQrOnboardingRequests(qrOnboardRes);
    setDeviceLoginRequests(devLoginRes);
    setDeviceResetRequests(devResetRes);
  }, [isAdmin]);

  const approveQrOnboarding = async (requestId: number) => {
    const res = await qrAuthApi.approveQrOnboardingRequest(requestId);
    await syncWorkspace();
    return res.message;
  };

  const rejectQrOnboarding = async (requestId: number, reason: string) => {
    const res = await qrAuthApi.rejectQrOnboardingRequest(requestId, reason);
    await syncWorkspace();
    return res.message;
  };

  const approveDeviceLogin = async (requestId: number, notes?: string) => {
    const res = await qrAuthApi.approveDeviceLoginRequest(requestId, notes);
    await syncWorkspace();
    return res.message;
  };

  const rejectDeviceLogin = async (requestId: number, notes: string) => {
    const res = await qrAuthApi.rejectDeviceLoginRequest(requestId, notes);
    await syncWorkspace();
    return res.message;
  };

  const approveDeviceReset = async (resetId: number, notes?: string) => {
    const res = await qrAuthApi.approveDeviceReset(resetId, notes);
    await syncWorkspace();
    return res;
  };

  const rejectDeviceReset = async (resetId: number, notes?: string) => {
    const res = await qrAuthApi.rejectDeviceReset(resetId, notes);
    await syncWorkspace();
    return res.message;
  };

  const issueUserDeviceResetQr = async (userId: string, notes?: string) => {
    const res = await qrAuthApi.issueUserDeviceResetQr(userId, notes);
    await syncWorkspace();
    return res;
  };

  const totalPendingAdminRequestsCount = useMemo(() => {
    const pendingGroupReqs = requests.filter((r) => r.status === 'pending').length;
    const pendingQrOnboard = qrOnboardingRequests.filter((r) => r.requestStatus === 'PENDING').length;
    const pendingDevLogins = deviceLoginRequests.filter((d) => d.requestStatus === 'PENDING').length;
    const pendingDevResets = deviceResetRequests.filter((r) => r.requestStatus === 'PENDING').length;
    return pendingGroupReqs + pendingQrOnboard + pendingDevLogins + pendingDevResets;
  }, [requests, qrOnboardingRequests, deviceLoginRequests, deviceResetRequests]);

  const resetToDefaultData = () => {
    // Refresh live workspace data from backend; preserve demo arrays if offline
    if (getAuthToken()) {
      syncWorkspace();
    } else {
      setUsers(INITIAL_USERS);
      setGroups(INITIAL_GROUPS);
      setMessagesByGroup({
        'group-admin-helpdesk': INITIAL_MESSAGES.filter((m) => m.groupId === 'group-admin-helpdesk'),
        'group-general': INITIAL_MESSAGES.filter((m) => m.groupId === 'group-general'),
      });
      setRequests(INITIAL_REQUESTS);
      setAuditLogs(INITIAL_AUDIT_LOGS);
      setLoginRecords(INITIAL_LOGIN_RECORDS);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        isAuthenticated,
        isAuthChecking,
        currentUser,
        login,
        completeQrLoginSession,
        logout,
        changePassword,
        isSecurityDeviceModalOpen,
        setIsSecurityDeviceModalOpen,

        theme,
        toggleTheme,
        setTheme,
        chatBackground,
        updateChatBackground,
        uploadChatBackgroundPhoto,
        isChatBackgroundOpen,
        setIsChatBackgroundOpen,

        portalMode,
        setPortalMode,
        adminTab,
        setAdminTab,

        users,
        groups,
        messages,
        requests,
        auditLogs,
        loginRecords,
        activeGroupId,
        activeGroup,
        activeView,
        searchQuery,
        isSidebarOpen,
        isMemberInspectorOpen,
        isChatFullScreen,

        isCreateGroupOpen,
        isManageMembersOpen,
        isInviteUserOpen,
        isDirectMessageModalOpen,
        selectedGroupForManage,
        isPromoteModalOpen,
        userToPromote,
        isEditUserModalOpen,
        userToEdit,
        isDeleteUserModalOpen,
        userToDelete,
        isChangeProfilePicOpen,
        userForProfilePic,
        isChangePasswordOpen,
        isFirstLoginPasswordPrompt,
        profileUser: profileUser ? users.find((u) => u.id === profileUser.id) || profileUser : null,

        setActiveGroupId,
        setActiveView,
        setSearchQuery,
        setIsSidebarOpen,
        toggleSidebar,
        setIsMemberInspectorOpen,
        setIsChatFullScreen,
        toggleChatFullScreen,
        setIsCreateGroupOpen,
        setIsManageMembersOpen,
        setIsInviteUserOpen,
        setIsDirectMessageModalOpen,
        setIsPromoteModalOpen,
        setIsEditUserModalOpen,
        setIsDeleteUserModalOpen,
        setIsChangeProfilePicOpen,
        setIsChangePasswordOpen,
        openUserProfile,
        closeUserProfile,
        dismissFirstLoginPrompt,
        updateProfilePicture,

        isAdmin,
        isTL,
        isSuperAdmin,
        isModerator,
        isGroupAdmin,
        canManageGroupMembers,
        canAccessGroup,
        isCurrentUserMember,
        isGroupCreatedByTL,
        getGroupUnreadCount,
        getGroupLastActivityMs,
        totalUnreadCount,

        createGroup,
        updateGroup,
        deleteGroup,
        addMembersToGroup,
        removeMemberFromGroup,
        toggleGroupAdmin,
        leaveGroup,
        joinPublicGroup,
        allowUserToPrivateGroup,

        startDirectMessage,
        openAdminHelpdesk,

        switchUser,
        addNewUser,
        updateUser,
        updateUserRole,
        promoteUser,
        updateUserStatus,
        deactivateUser,
        reactivateUser,
        deleteUser,

        activeCall,
        callHistory,
        isCallDirectoryOpen,
        setIsCallDirectoryOpen,
        localStream,
        remoteStream,
        isMuted,
        isCameraOff,
        callMediaNotice,
        callError,
        callDurationSeconds,
        startCall,
        acceptIncomingCall,
        rejectIncomingCall,
        endActiveCall,
        dismissCallError,
        toggleMute,
        toggleCamera,
        refreshCallHistory,

        isHtMeetOpen,
        htMeetTargetCode,
        htMeetDefaultTitle,
        htMeetGroupId,
        openHtMeet,
        closeHtMeet,

        recordLogin,

        sendMessage,
        uploadAttachmentFile,
        markGroupMessagesAsRead,
        deleteMessage,
        messageToDelete,
        pendingDeletes,
        requestDeleteMessage,
        cancelDeleteMessage,
        confirmDeleteMessage,
        undoDeleteMessage,
        liveNotifications,
        dismissLiveNotification,
        openNotificationChat,
        toggleReaction,
        togglePinMessage,

        qrOnboardingRequests,
        deviceLoginRequests,
        deviceResetRequests,
        totalPendingAdminRequestsCount,
        refreshQrAdminQueues,
        approveQrOnboarding,
        rejectQrOnboarding,
        approveDeviceLogin,
        rejectDeviceLogin,
        approveDeviceReset,
        rejectDeviceReset,
        issueUserDeviceResetQr,
        requestGroupAccess,
        handleAccessRequest,

        resetToDefaultData,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
