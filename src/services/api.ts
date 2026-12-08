import type {
  User,
  Group,
  Message,
  MessageAttachment,
  AccessRequest,
  AuditLogItem,
  LoginRecord,
  UserRole,
  UserStatus,
  GroupType,
  CallSession,
  CallType,
  AuthSessionPayload,
  GenerateRegistrationQrResponse,
  VerifyRegistrationTokenResponse,
  CompleteRegistrationResponse,
  DeviceRegistrationPayload,
  GenerateLoginQrResponse,
  LoginChallengeInitResponse,
  LoginChallengeStatusResponse,
  VerifyDeviceResponse,
  DeviceLoginRequestStatus,
  DeviceRebindVerifyResponse,
  EmployeeSecurityQuestionsView,
  DeviceVerificationChallenge,
  EmployeeDeviceInfo,
  DeviceResetRequestItem,
  QrOnboardingRequestItem,
  DeviceLoginRequestItem,
  DeviceAuthType,
  HtMeetingMessage,
  HtMeetingRoom,
  HtMeetingSignal,
} from '../types';

const TOKEN_STORAGE_KEY = 'novahomo_session_token_v1';

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let parsed: ApiEnvelope<T> | null = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    return {
      success: false,
      error: parsed?.error || parsed?.message || `HTTP ${res.status}`,
    };
  }

  if (parsed && typeof parsed.success === 'boolean') {
    return parsed;
  }

  return {
    success: true,
    data: parsed as unknown as T,
  };
}

export const chatApi = {
  login: (identifier: string, password: string) =>
    request<{ token: string; tokenType: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  me: () => request<User>('/auth/me'),

  logout: () =>
    request<string>('/auth/logout', {
      method: 'POST',
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<User>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getUsers: () => request<User[]>('/users'),

  createUser: (payload: {
    employeeId?: string;
    name: string;
    username: string;
    email: string;
    password?: string;
    department: string;
    role: 'intern' | 'employee' | 'tl';
    title: string;
    phone?: string;
    shiftHours?: string;
  }) =>
    request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (userId: string, updates: Partial<User>) =>
    request<User>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  promoteUser: (
    userId: string,
    payload: { role: UserRole; title?: string; department?: string }
  ) =>
    request<User>(`/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateUserStatus: (userId: string, status: UserStatus) =>
    request<User>(`/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateAvatarUrl: (userId: string, avatarUrl: string) =>
    request<User>(`/users/${userId}/avatar`, {
      method: 'POST',
      body: JSON.stringify({ avatarUrl }),
    }),

  updateChatBackground: (userId: string, chatBackground: string) =>
    request<User>(`/users/${userId}/background`, {
      method: 'PATCH',
      body: JSON.stringify({ chatBackground }),
    }),

  deleteUser: (userId: string) =>
    request<string>(`/users/${userId}`, {
      method: 'DELETE',
    }),

  getAllLoginRecords: () => request<LoginRecord[]>('/users/login-records/all'),

  getGroups: () => request<Group[]>('/groups'),

  createGroup: (payload: {
    name: string;
    description: string;
    type: GroupType;
    topic?: string;
    memberIds: string[];
    adminIds?: string[];
  }) =>
    request<Group>('/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGroup: (groupId: string, updates: { topic?: string; description?: string }) =>
    request<Group>(`/groups/${groupId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    }),

  deleteGroup: (groupId: string) =>
    request<string>(`/groups/${groupId}`, {
      method: 'DELETE',
    }),

  joinPublicGroup: (groupId: string) =>
    request<Group>(`/groups/${groupId}/join`, {
      method: 'POST',
    }),

  leaveGroup: (groupId: string) =>
    request<string>(`/groups/${groupId}/leave`, {
      method: 'POST',
    }),

  addMemberToGroup: (groupId: string, userId: string) =>
    request<Group>(`/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  removeMemberFromGroup: (groupId: string, userId: string) =>
    request<string>(`/groups/${groupId}/members/${userId}`, {
      method: 'DELETE',
    }),

  toggleGroupAdmin: (groupId: string, userId: string) =>
    request<Group>(`/groups/${groupId}/members/${userId}/admin`, {
      method: 'PATCH',
    }),

  startDirectMessage: (targetUserId: string) =>
    request<Group>('/groups/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),

  getMessages: (groupId: string) =>
    request<Message[]>(`/groups/${groupId}/messages`),

  sendMessage: (
    groupId: string,
    content: string,
    attachments?: MessageAttachment[]
  ) =>
    request<Message>(`/groups/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, attachments }),
    }),

  markGroupAsRead: (groupId: string) =>
    request<{ updated: number }>(`/groups/${groupId}/read`, {
      method: 'POST',
    }),

  toggleReaction: (messageId: string, emoji: string) =>
    request<Message>(`/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    }),

  togglePinMessage: (messageId: string) =>
    request<Message>(`/messages/${messageId}/pin`, {
      method: 'PATCH',
    }),

  deleteMessage: (messageId: string) =>
    request<string>(`/messages/${messageId}`, {
      method: 'DELETE',
    }),

  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<MessageAttachment>('/files/upload', {
      method: 'POST',
      body: formData,
    });
  },

  getRequests: () => request<AccessRequest[]>('/requests'),

  submitRequest: (groupId: string, note?: string) =>
    request<AccessRequest>('/requests', {
      method: 'POST',
      body: JSON.stringify({ groupId, note }),
    }),

  handleRequest: (requestId: string, approved: boolean) =>
    request<AccessRequest>(`/requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ approved }),
    }),

  getAuditLogs: () => request<AuditLogItem[]>('/audit'),

  // In-Portal Calling & Signaling (Anyone can call anyone)
  initiateCall: (targetUserId: string, callType: CallType, offerSdp?: string) =>
    request<CallSession>('/calls/initiate', {
      method: 'POST',
      body: JSON.stringify({ targetUserId, callType, offerSdp }),
    }),

  getActiveCall: () => request<CallSession | null>('/calls/active'),

  getCallHistory: () => request<CallSession[]>('/calls/history'),

  acceptCall: (callId: string, answerSdp?: string) =>
    request<CallSession>(`/calls/${callId}/accept`, {
      method: 'POST',
      body: JSON.stringify({ answerSdp }),
    }),

  rejectCall: (callId: string) =>
    request<CallSession>(`/calls/${callId}/reject`, {
      method: 'POST',
    }),

  endCall: (callId: string) =>
    request<CallSession>(`/calls/${callId}/end`, {
      method: 'POST',
    }),

  sendCallSignal: (
    callId: string,
    payload: { offerSdp?: string; answerSdp?: string; candidate?: string }
  ) =>
    request<CallSession>(`/calls/${callId}/signal`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // HT Meet Video Conferencing (Google Meet Style)
  meetings: {
    create: (payload?: {
      title?: string;
      groupId?: string;
      micMuted?: boolean;
      cameraOff?: boolean;
      scheduledFor?: string;
      durationMinutes?: number;
      createLinkOnly?: boolean;
    }) =>
      request<HtMeetingRoom>('/meetings', {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      }),

    list: () => request<HtMeetingRoom[]>('/meetings'),

    get: (code: string) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}`),

    start: (code: string) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/start`, {
        method: 'POST',
      }),

    join: (
      code: string,
      payload?: { micMuted?: boolean; cameraOff?: boolean }
    ) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/join`, {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      }),

    leave: (code: string, closePermanently?: boolean) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/leave`, {
        method: 'POST',
        body: JSON.stringify({ closePermanently: Boolean(closePermanently) }),
      }),

    updateState: (
      code: string,
      payload: {
        micMuted?: boolean;
        cameraOff?: boolean;
        screenSharing?: boolean;
        handRaised?: boolean;
      }
    ) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/state`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),

    sendChat: (code: string, content: string) =>
      request<HtMeetingMessage>(`/meetings/${encodeURIComponent(code)}/chat`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),

    sendSignal: (
      code: string,
      payload: { toUserId: string; signalType: string; payload: string }
    ) =>
      request<HtMeetingSignal>(`/meetings/${encodeURIComponent(code)}/signals`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    pollSignals: (code: string, sinceId = 0) =>
      request<HtMeetingSignal[]>(
        `/meetings/${encodeURIComponent(code)}/signals?sinceId=${sinceId}`
      ),

    muteAllParticipants: (code: string) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/mute-all`, {
        method: 'POST',
      }),

    toggleLock: (code: string, locked?: boolean) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/lock`, {
        method: 'PATCH',
        body: JSON.stringify(locked === undefined ? {} : { locked }),
      }),

    kickParticipant: (code: string, targetUserId: string) =>
      request<HtMeetingRoom>(
        `/meetings/${encodeURIComponent(code)}/kick/${encodeURIComponent(targetUserId)}`,
        { method: 'POST' }
      ),

    end: (code: string) =>
      request<HtMeetingRoom>(`/meetings/${encodeURIComponent(code)}/end`, {
        method: 'POST',
      }),
  },
};

export function getHtMeetWebSocketUrl(code: string, token: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws-meet?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`;
}

export class QrApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, code?: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'QrApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function qrRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = false } = options;
  const headers = new Headers({
    Accept: 'application/json',
  });

  if (typeof window !== 'undefined' && window.location?.origin) {
    headers.set('X-Client-Base-Url', window.location.origin);
  }
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data: Record<string, unknown> | null = null;
  try {
    data = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const msg =
      (typeof data?.message === 'string' && data.message) ||
      (typeof data?.error === 'string' && data.error) ||
      `Request failed (${res.status})`;
    throw new QrApiError(
      msg,
      res.status,
      typeof data?.code === 'string' ? data.code : undefined,
      (data?.fieldErrors as Record<string, string> | undefined) || undefined
    );
  }

  return data as unknown as T;
}

export const qrAuthApi = {
  getNetworkInfo: () =>
    qrRequest<{ lanIp: string | null; port: number; qrBaseUrl: string }>('/system/network-info'),

  // QR Employee Registration
  generateRegistrationQr: (payload: {
    employeeId: string;
    name: string;
    email: string;
    designation: string;
    department?: string;
    role?: string;
  }) =>
    qrRequest<GenerateRegistrationQrResponse>('/registration/generate-qr', {
      method: 'POST',
      body: payload,
    }),

  verifyRegistrationToken: (token: string) =>
    qrRequest<VerifyRegistrationTokenResponse>(
      `/registration/verify-token?token=${encodeURIComponent(token)}`
    ),

  completeRegistration: (payload: {
    token: string;
    password: string;
    confirmPassword: string;
    securityAnswers: Array<{ questionId: number; answer: string }>;
    device: DeviceRegistrationPayload;
  }) =>
    qrRequest<CompleteRegistrationResponse>('/registration/complete', {
      method: 'POST',
      body: payload,
    }),

  verifyDeviceRebindToken: (token: string) =>
    qrRequest<DeviceRebindVerifyResponse>(
      `/registration/device-rebind/verify-token?token=${encodeURIComponent(token)}`
    ),

  completeDeviceRebind: (payload: {
    token: string;
    password: string;
    securityAnswers: Array<{ questionId: number; answer: string }>;
    device: DeviceRegistrationPayload;
  }) =>
    qrRequest<{ message: string }>('/registration/device-rebind/complete', {
      method: 'POST',
      body: payload,
    }),

  // 60-Second QR Login Challenge
  generateLoginQr: (identifier: string) =>
    qrRequest<GenerateLoginQrResponse>('/auth/generate-login-qr', {
      method: 'POST',
      body: { identifier },
    }),

  initLoginChallenge: (challenge: string) =>
    qrRequest<LoginChallengeInitResponse>(
      `/auth/login-challenge/init?challenge=${encodeURIComponent(challenge)}`
    ),

  getLoginChallengeStatus: (sessionId: string) =>
    qrRequest<LoginChallengeStatusResponse>(
      `/auth/login-challenge/status?sessionId=${encodeURIComponent(sessionId)}`
    ),

  claimLoginSession: (sessionId: string) =>
    qrRequest<AuthSessionPayload>('/auth/login-challenge/claim', {
      method: 'POST',
      body: { sessionId },
    }),

  verifyDevice: (payload: {
    challenge: string;
    authType: DeviceAuthType;
    credentialId: string;
    signature: string;
    authenticatorData?: string;
    clientDataJSON?: string;
    userHandle?: string | null;
  }) =>
    qrRequest<VerifyDeviceResponse>('/auth/verify-device', {
      method: 'POST',
      body: payload,
    }),

  passwordLogin: (payload: {
    challenge: string;
    deviceVerificationToken: string;
    password: string;
  }) =>
    qrRequest<AuthSessionPayload>('/auth/password-login', {
      method: 'POST',
      body: payload,
    }),

  securityQuestionLogin: (payload: {
    challenge: string;
    deviceVerificationToken: string;
    answers: Array<{ questionId: number; answer: string }>;
  }) =>
    qrRequest<AuthSessionPayload>('/auth/security-question-login', {
      method: 'POST',
      body: payload,
    }),

  submitUnauthorizedDeviceRequest: (payload: {
    challenge: string;
    password: string;
    reason: string;
    device: DeviceRegistrationPayload;
  }) =>
    qrRequest<DeviceLoginRequestStatus>('/auth/unauthorized-device-request', {
      method: 'POST',
      body: payload,
    }),

  getUnauthorizedDeviceRequestStatus: (requestId: number, challenge: string) =>
    qrRequest<DeviceLoginRequestStatus>(
      `/auth/unauthorized-device-request/status?requestId=${encodeURIComponent(
        String(requestId)
      )}&challenge=${encodeURIComponent(challenge)}`
    ),

  // Logged-in User Device & Security Questions
  getMySecurityQuestions: () =>
    qrRequest<EmployeeSecurityQuestionsView>('/employee/security-questions', { auth: true }),

  getMyDeviceChallenge: () =>
    qrRequest<DeviceVerificationChallenge>('/employee/device-challenge', { auth: true }),

  updateMySecurityQuestions: (payload: {
    currentPassword: string;
    authType?: DeviceAuthType;
    credentialId?: string;
    challenge?: string;
    signature?: string;
    authenticatorData?: string;
    clientDataJSON?: string;
    userHandle?: string | null;
    securityAnswers: Array<{ questionId: number; answer: string }>;
  }) =>
    qrRequest<{ message: string }>('/employee/security-questions', {
      method: 'PUT',
      auth: true,
      body: payload,
    }),

  getMyActiveDevice: () =>
    qrRequest<EmployeeDeviceInfo | null>('/employee/device', { auth: true }),

  getMyDeviceResets: () =>
    qrRequest<DeviceResetRequestItem[]>('/employee/device-resets', { auth: true }),

  requestMyDeviceReset: (currentPassword: string, reason: string) =>
    qrRequest<DeviceResetRequestItem>('/employee/device-reset-request', {
      method: 'POST',
      auth: true,
      body: { currentPassword, reason },
    }),

  initiateFirstTimeDeviceBindQr: () =>
    qrRequest<DeviceResetRequestItem>('/employee/device-bind-qr', {
      method: 'POST',
      auth: true,
    }),

  // Admin / TL QR Governance inside existing AdminDashboard
  getPendingQrOnboardingRequests: () =>
    qrRequest<QrOnboardingRequestItem[]>('/qr-admin/requests/pending', { auth: true }),

  getQrOnboardingRequestDetails: (requestId: number) =>
    qrRequest<QrOnboardingRequestItem>(`/qr-admin/requests/${requestId}`, { auth: true }),

  approveQrOnboardingRequest: (requestId: number) =>
    qrRequest<{ message: string }>(`/qr-admin/requests/${requestId}/approve`, {
      method: 'PUT',
      auth: true,
    }),

  rejectQrOnboardingRequest: (requestId: number, reason: string) =>
    qrRequest<{ message: string }>(`/qr-admin/requests/${requestId}/reject`, {
      method: 'PUT',
      auth: true,
      body: { reason },
    }),

  getDeviceLoginRequests: () =>
    qrRequest<DeviceLoginRequestItem[]>('/qr-admin/device-login-requests', { auth: true }),

  approveDeviceLoginRequest: (requestId: number, notes?: string) =>
    qrRequest<{ message: string }>(`/qr-admin/device-login-requests/${requestId}/approve`, {
      method: 'PUT',
      auth: true,
      body: { notes: notes || 'Approved mobile device for login' },
    }),

  rejectDeviceLoginRequest: (requestId: number, notes: string) =>
    qrRequest<{ message: string }>(`/qr-admin/device-login-requests/${requestId}/reject`, {
      method: 'PUT',
      auth: true,
      body: { notes },
    }),

  getDeviceResetRequests: () =>
    qrRequest<DeviceResetRequestItem[]>('/qr-admin/device-resets', { auth: true }),

  approveDeviceReset: (resetId: number, notes?: string) =>
    qrRequest<DeviceResetRequestItem>(`/qr-admin/device-resets/${resetId}/approve`, {
      method: 'PUT',
      auth: true,
      body: { notes: notes || 'Approved by administrator' },
    }),

  rejectDeviceReset: (resetId: number, notes?: string) =>
    qrRequest<{ message: string }>(`/qr-admin/device-resets/${resetId}/reject`, {
      method: 'PUT',
      auth: true,
      body: { notes: notes || 'Rejected by administrator' },
    }),

  issueUserDeviceResetQr: (userId: string, notes?: string) =>
    qrRequest<DeviceResetRequestItem>(`/qr-admin/users/${encodeURIComponent(userId)}/device-reset-qr`, {
      method: 'POST',
      auth: true,
      body: { notes: notes || 'Admin initiated device binding/reset' },
    }),
};
