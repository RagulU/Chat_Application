export type UserRole = 'admin' | 'tl' | 'employee' | 'intern' | 'moderator';

export type UserStatus = 'active' | 'pending' | 'rejected' | 'suspended';

export type UserPresence = 'online' | 'busy' | 'away' | 'offline';

export type ThemeMode = 'light' | 'dark';

export interface ChatBackgroundConfig {
  mode: 'default' | 'color' | 'photo';
  value: string; // hex color, preset id, or image URL/DataURL
  label?: string;
  isDark?: boolean;
  overlayOpacity?: number;
}

export interface User {
  id: string;
  employeeId?: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  presence: UserPresence;
  department: string;
  title: string;
  joinedAt: string;
  promotedAt?: string;
  phone?: string;
  lastLogin?: string;
  shiftHours?: string;
  passwordChanged?: boolean;
  passwordChangedAt?: string;
  chatBackground?: string;
  registrationCompleted?: boolean;
  deviceBound?: boolean;
  deviceName?: string;
  deviceAuthType?: DeviceAuthType | string;
  rejectedReason?: string;
}

export type DeviceAuthType = 'WEBAUTHN' | 'ECDSA_P256';
export type QrRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface SecurityQuestion {
  id: number;
  questionText: string;
}

export interface WebAuthnRegistrationOptions {
  rpId: string;
  rpName: string;
  challenge: string;
  userId: string;
  userName: string;
  userDisplayName: string;
}

export interface DeviceRegistrationPayload {
  authType: DeviceAuthType;
  credentialId: string;
  deviceName: string;
  deviceType: string;
  attestationObject?: string;
  clientDataJSON?: string;
  transports?: string[];
  publicKeySpki?: string;
  registrationSignature?: string;
  challenge?: string;
}

export interface GenerateRegistrationQrResponse {
  employeeId: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  role: string;
  registrationUrl: string;
  qrCodeImage: string;
  expiresAt: string;
  expiresInSeconds: number;
}

export interface VerifyRegistrationTokenResponse {
  employeeId: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  role: string;
  expiresAt: string;
  securityQuestions: SecurityQuestion[];
  webauthnOptions: WebAuthnRegistrationOptions;
}

export interface CompleteRegistrationResponse {
  employeeId: string;
  name: string;
  accountStatus: UserStatus;
  message: string;
}

export interface GenerateLoginQrResponse {
  qrCodeImage: string;
  loginUrl: string;
  sessionId: string;
  expiresInSeconds: number;
  expiresAt: string;
}

export interface LoginChallengeInitResponse {
  employeeId: string;
  name: string;
  designation: string;
  authType: DeviceAuthType;
  credentialId: string;
  rpId: string;
  rpName: string;
  userId: string;
  webauthnChallenge: string;
  expiresAt: string;
  remainingSeconds: number;
  deviceAlreadyVerified: boolean;
}

export interface LoginChallengeStatusResponse {
  status: 'WAITING_FOR_DEVICE' | 'DEVICE_VERIFIED' | 'COMPLETED' | 'EXPIRED';
  remainingSeconds: number;
  deviceVerified: boolean;
  completed: boolean;
}

export interface VerifyDeviceResponse {
  deviceVerified: boolean;
  deviceVerificationToken: string;
  employeeId: string;
  employeeName: string;
  securityQuestions: SecurityQuestion[];
  message: string;
}

export interface DeviceLoginRequestStatus {
  requestId: number;
  status: QrRequestStatus;
  reviewNotes?: string;
}

export interface EmployeeDeviceInfo {
  id: number;
  userId: string;
  employeeId: string;
  employeeName: string;
  deviceName: string;
  deviceType: string;
  authType: DeviceAuthType;
  credentialIdPreview: string;
  userAgentSummary?: string;
  registeredAt: string;
  active: boolean;
  revokedAt?: string;
}

export interface QrOnboardingRequestItem {
  requestId: number;
  userId: string;
  employeeId: string;
  employeeName: string;
  email: string;
  designation: string;
  department?: string;
  role: UserRole;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByAdminName?: string;
  deviceRegistered: boolean;
  deviceName?: string;
  deviceType?: string;
  deviceAuthType?: DeviceAuthType;
  device?: EmployeeDeviceInfo;
  accountStatus: UserStatus;
  requestStatus: QrRequestStatus;
  rejectionReason?: string;
  securityQuestionCount: number;
}

export interface DeviceResetRequestItem {
  id: number;
  userId: string;
  employeeId: string;
  employeeName: string;
  email: string;
  reason: string;
  requestStatus: QrRequestStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByAdminName?: string;
  reviewNotes?: string;
  rebindUrl?: string;
  rebindQrImage?: string;
  resetTokenExpiresAt?: string;
  resetUsed: boolean;
}

export interface DeviceLoginRequestItem {
  id: number;
  userId: string;
  employeeId: string;
  employeeName: string;
  email: string;
  designation: string;
  deviceName: string;
  deviceType: string;
  authType: DeviceAuthType;
  credentialIdPreview: string;
  reason?: string;
  requestStatus: QrRequestStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedByAdminName?: string;
  reviewNotes?: string;
}

export interface DeviceRebindVerifyResponse {
  employeeId: string;
  name: string;
  email: string;
  designation: string;
  expiresAt: string;
  firstTimeBind: boolean;
  securityQuestions: SecurityQuestion[];
  webauthnOptions: WebAuthnRegistrationOptions;
}

export interface DeviceVerificationChallenge {
  authType: DeviceAuthType;
  credentialId: string;
  rpId: string;
  challenge: string;
}

export interface EmployeeSecurityQuestionsView {
  selectedQuestions: SecurityQuestion[];
  availableQuestions: SecurityQuestion[];
  deviceBound: boolean;
}

export interface AuthSessionPayload {
  token: string;
  accessToken?: string;
  refreshToken?: string;
  tokenType: string;
  expiresInSeconds?: number;
  user: User;
}

export type GroupType = 'public' | 'private' | 'direct' | 'admin-support';

export interface Group {
  id: string;
  name: string;
  description: string;
  type: GroupType;
  topic?: string;
  createdById: string;
  createdByRole?: UserRole;
  createdByName?: string;
  createdAt: string;
  adminIds: string[]; // Members who have admin privileges in this specific group
  memberIds: string[]; // Permitted members in this group
  isArchived?: boolean;
  avatar?: string;
  directUserIds?: [string, string]; // For 1-on-1 direct messages
  isAdminHelpdesk?: boolean; // Dedicated direct channel to Admin
  unreadCount?: number;
  lastMessageAt?: string;
  lastMessagePreview?: string;
  lastMessageId?: string;
  lastMessageSenderId?: string;
  lastMessageSenderName?: string;
  lastMessageIsSystem?: boolean;
}

export interface PendingDeletedMessage {
  message: Message;
  expiresAt: number;
}

export interface LiveMessageNotification {
  id: string;
  messageId: string;
  groupId: string;
  groupName: string;
  groupType: GroupType;
  isAdminHelpdesk?: boolean;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  contentPreview: string;
  receivedAt: number;
  expiresAt: number;
}

export interface MessageAttachment {
  name: string;
  size: string;
  sizeInBytes?: number;
  type: 'image' | 'file' | 'code' | 'video' | 'archive';
  url?: string;
}

export interface Message {
  id: string;
  groupId: string;
  senderId: string;
  content: string;
  createdAt: string;
  reactions: Record<string, string[]>; // emoji -> array of userIds
  attachments?: MessageAttachment[];
  isPinned?: boolean;
  isSystem?: boolean; // For system join/leave/removal announcements
  replyToId?: string;
  readBy?: string[]; // userIds who have viewed this message
}

export interface AccessRequest {
  id: string;
  userId: string;
  groupId?: string; // If undefined, request is to join the Organization itself
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  note?: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface LoginRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  loginTime: string;
  logoutTime?: string;
  hoursLogged: number;
  status: 'active' | 'completed' | 'overtime' | 'short';
  ipAddress: string;
  device: string;
  location: string;
}

export type CallType = 'audio' | 'video';

export type CallStatus = 'RINGING' | 'ACTIVE' | 'REJECTED' | 'ENDED' | 'MISSED';

export interface CallSession {
  id: string;
  callerId: string;
  callerName: string;
  callerUsername?: string;
  callerAvatar?: string;
  callerRole?: UserRole;
  callerTitle?: string;
  callerPhone?: string;
  calleeId: string;
  calleeName: string;
  calleeUsername?: string;
  calleeAvatar?: string;
  calleeRole?: UserRole;
  calleeTitle?: string;
  calleePhone?: string;
  callType: CallType;
  status: CallStatus;
  offerSdp?: string;
  answerSdp?: string;
  callerIceCandidates?: string[];
  calleeIceCandidates?: string[];
  startedAt: string;
  answeredAt?: string;
  endedAt?: string;
  endedById?: string;
}

export type PortalMode = 'admin' | 'user';

export interface HtMeetingParticipant {
  userId: string;
  employeeId?: string;
  name: string;
  avatar?: string;
  role: UserRole;
  title?: string;
  host: boolean;
  active: boolean;
  micMuted: boolean;
  cameraOff: boolean;
  screenSharing: boolean;
  handRaised: boolean;
  joinedAt: string;
}

export interface HtMeetingMessage {
  id: number;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  senderRole?: UserRole;
  content: string;
  createdAt: string;
}

export interface HtMeetingSignal {
  id: number;
  meetingCode: string;
  fromUserId: string;
  toUserId: string;
  signalType: 'OFFER' | 'ANSWER' | 'ICE' | string;
  payload: string;
  createdAt: string;
}

export interface HtMeetingRoom {
  id: string;
  meetingCode: string;
  title: string;
  hostId: string;
  hostName: string;
  hostAvatar?: string;
  groupId?: string | null;
  status: 'LIVE' | 'SCHEDULED' | 'ENDED' | string;
  locked: boolean;
  createdAt: string;
  scheduledFor?: string | null;
  durationMinutes?: number | null;
  startedAt?: string | null;
  endedAt?: string | null;
  activeParticipantCount: number;
  participants: HtMeetingParticipant[];
  messages: HtMeetingMessage[];
}

export type AdminTab = 'overview' | 'calendar' | 'members' | 'groups' | 'admin-chat' | 'requests' | 'audit';

export type ActiveView = 'chat' | 'admin-dashboard' | 'admin-users' | 'admin-groups' | 'admin-requests' | 'audit-log';
