import React, { useState, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  Users,
  FileCheck,
  Shield,
  Activity,
  UserPlus,
  Search,
  Trash2,
  Lock,
  Hash,
  Calendar,
  MessageSquare,
  UserX,
  UserCheck,
  ArrowUpRight,
  Award,
  Edit,
  Sparkles,
  Camera,
  KeyRound,
  Phone,
  PhoneCall,
  Smartphone,
  QrCode,
  Eye,
  Check,
  X as XIcon,
} from 'lucide-react';
import { LoginHoursCalendar } from './LoginHoursCalendar';
import { ChatArea } from '../chat/ChatArea';
import { MemberInspector } from '../chat/MemberInspector';
import { Sidebar } from '../layout/Sidebar';
import { getDepartmentFilterList } from '../../utils/chatHelpers';
import { PromoteModal } from '../modals/PromoteModal';
import { EditUserModal } from '../modals/EditUserModal';
import { DeleteUserModal } from '../modals/DeleteUserModal';
import {
  DeviceRebindQrModal,
  QrOnboardingDetailsModal,
  QrRejectReasonModal,
} from './QrAdminModals';
import { qrAuthApi } from '../../services/api';
import type { DeviceResetRequestItem, QrOnboardingRequestItem } from '../../types';

export const AdminDashboard: React.FC = () => {
  const {
    users,
    groups,
    requests,
    qrOnboardingRequests,
    deviceLoginRequests,
    deviceResetRequests,
    totalPendingAdminRequestsCount,
    auditLogs,
    currentUser,
    adminTab,
    setAdminTab,
    setPortalMode,
    deactivateUser,
    reactivateUser,
    handleAccessRequest,
    approveQrOnboarding,
    rejectQrOnboarding,
    approveDeviceLogin,
    rejectDeviceLogin,
    approveDeviceReset,
    rejectDeviceReset,
    issueUserDeviceResetQr,
    setIsInviteUserOpen,
    setIsCreateGroupOpen,
    setIsManageMembersOpen,
    setIsPromoteModalOpen,
    setIsEditUserModalOpen,
    setIsDeleteUserModalOpen,
    setIsChangeProfilePicOpen,
    activeGroupId,
    setActiveGroupId,
    isSidebarOpen,
    isChatFullScreen,
    isGroupCreatedByTL,
    startCall,
  } = useChat();

  const [searchMember, setSearchMember] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterRole, setFilterRole] = useState<string>('All');
  const [qrBanner, setQrBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [qrDetailsModal, setQrDetailsModal] = useState<QrOnboardingRequestItem | null>(null);
  const [qrRejectModal, setQrRejectModal] = useState<{
    id: number;
    targetType: 'onboarding' | 'device-login';
    reason: string;
  } | null>(null);
  const [rebindQrModal, setRebindQrModal] = useState<DeviceResetRequestItem | null>(null);

  // Stats calculation
  const totalUsers = users.length;
  const suspendedUsers = users.filter((u) => u.status === 'suspended').length;
  const internUsers = users.filter((u) => u.role === 'intern').length;
  const employeeUsers = users.filter((u) => u.role === 'employee').length;
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const pendingQrOnboarding = qrOnboardingRequests.filter((r) => r.requestStatus === 'PENDING');
  const passwordChangedUsers = users.filter((u) => Boolean(u.passwordChanged));

  const departments = useMemo(() => getDepartmentFilterList(users), [users]);

  const filteredUsers = useMemo(() => {
    const q = searchMember.toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.username ? u.username.toLowerCase().includes(q) : false) ||
        (u.employeeId ? u.employeeId.toLowerCase().includes(q) : false) ||
        u.title.toLowerCase().includes(q);

      const matchDept = filterDepartment === 'All' || u.department === filterDepartment;
      const matchStatus = filterStatus === 'All' || u.status === filterStatus;
      const matchRole = filterRole === 'All' || u.role === filterRole;

      return matchSearch && matchDept && matchStatus && matchRole;
    });
  }, [users, searchMember, filterDepartment, filterStatus, filterRole]);

  const runQrAction = async (fn: () => Promise<string>) => {
    setQrBanner(null);
    try {
      const message = await fn();
      setQrBanner({ type: 'success', message });
    } catch (err) {
      setQrBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'QR action failed.',
      });
    }
  };

  const handleIssueUserResetQr = async (userId: string) => {
    setQrBanner(null);
    try {
      const res = await issueUserDeviceResetQr(userId);
      setRebindQrModal(res);
      setQrBanner({
        type: 'success',
        message: `Issued one-time device binding QR for ${res.employeeName}.`,
      });
    } catch (err) {
      setQrBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to issue device QR.',
      });
    }
  };

  const handleApproveDeviceReset = async (resetId: number) => {
    setQrBanner(null);
    try {
      const res = await approveDeviceReset(resetId);
      setRebindQrModal(res);
      setQrBanner({
        type: 'success',
        message: `Approved device reset and generated one-time QR for ${res.employeeName}.`,
      });
    } catch (err) {
      setQrBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to approve device reset.',
      });
    }
  };

  const handleInspectQrDetail = async (req: QrOnboardingRequestItem) => {
    try {
      const fresh = await qrAuthApi.getQrOnboardingRequestDetails(req.requestId);
      setQrDetailsModal(fresh);
    } catch {
      setQrDetailsModal(req);
    }
  };

  const handleQrRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrRejectModal) return;
    const { id, targetType, reason } = qrRejectModal;
    setQrRejectModal(null);
    await runQrAction(() =>
      targetType === 'onboarding' ? rejectQrOnboarding(id, reason) : rejectDeviceLogin(id, reason)
    );
  };

  const renderUserStatusBadges = (user: (typeof users)[number]) => (
    <div className="flex flex-wrap items-center gap-1.5">
      {user.status === 'active' && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#226144] dark:bg-emerald-400" /> Active
        </span>
      )}
      {user.status === 'pending' && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" /> Pending QR
        </span>
      )}
      {user.status === 'rejected' && (
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
          title={user.rejectedReason || 'Rejected'}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" /> Rejected
        </span>
      )}
      {user.status === 'suspended' && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" /> De-activated
        </span>
      )}

      {user.deviceBound && (
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-[#193024] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]"
          title={`Device: ${user.deviceName || 'Phone'} (${user.deviceAuthType || 'ECDSA'})`}
        >
          <Smartphone className="w-2.5 h-2.5" />
          {user.deviceName || 'Device Bound'}
        </span>
      )}

      {user.passwordChanged ? (
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800"
          title={
            user.passwordChangedAt
              ? `Password changed on ${new Date(user.passwordChangedAt).toLocaleString()}`
              : 'User changed initial password'
          }
        >
          <KeyRound className="w-2.5 h-2.5" />
          Password changed
        </span>
      ) : (
        user.role !== 'admin' && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 dark:bg-[#222B25] text-stone-600 dark:text-[#9CA89F] border border-stone-200 dark:border-[#2E3732]">
            Default password
          </span>
        )
      )}
    </div>
  );

  const renderUserActionButtons = (
    user: (typeof users)[number],
    isCurrent: boolean,
    isSuspended: boolean
  ) => (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      {!isCurrent && user.status === 'active' && (
        <button
          type="button"
          onClick={() => handleIssueUserResetQr(user.id)}
          className="p-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#1E2521] hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#DFD6C7] dark:border-[#2C523D] transition-colors cursor-pointer"
          title={`Issue one-time device bind / reset QR for ${user.name}`}
        >
          <QrCode className="w-3.5 h-3.5" />
        </button>
      )}

      {!isCurrent && user.status === 'active' && (
        <button
          type="button"
          onClick={() => startCall(user, 'audio')}
          className="p-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] transition-colors cursor-pointer"
          title={`Call ${user.name}`}
        >
          <PhoneCall className="w-3.5 h-3.5" />
        </button>
      )}

      {!isCurrent && (
        <button
          onClick={() => setIsPromoteModalOpen(true, user)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-bold transition-colors cursor-pointer"
          title="Promote User Role"
        >
          <Award className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
          <span>Promote</span>
        </button>
      )}

      <button
        onClick={() => setIsEditUserModalOpen(true, user)}
        className="p-1.5 rounded-lg bg-[#FAF7F2] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] border border-[#DFD6C7] dark:border-[#2B332E] text-[#2D2A26] dark:text-[#EAE6DF] transition-colors cursor-pointer"
        title="Edit user profile & credentials"
      >
        <Edit className="w-3.5 h-3.5" />
      </button>

      {!isCurrent &&
        (isSuspended ? (
          <button
            onClick={() => reactivateUser(user.id)}
            className="p-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] transition-colors cursor-pointer"
            title="Reactivate account"
          >
            <UserCheck className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            onClick={() => deactivateUser(user.id)}
            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
            title="Deactivate account"
          >
            <UserX className="w-3.5 h-3.5" />
          </button>
        ))}

      {!isCurrent && (
        <button
          onClick={() => setIsDeleteUserModalOpen(true, user)}
          className="p-1.5 rounded-lg text-[#8C8375] hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer"
          title="Permanently remove user"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex-1 flex overflow-hidden bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] transition-colors">
      {/* Collapsible Chats & Channels Sidebar (Hidden in Full Screen; Controlled by Header Hamburger Menu) */}
      {!isChatFullScreen && isSidebarOpen && <Sidebar />}

      {/* Main Scrollable Admin Command Center */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto">
        {/* Top Admin Dashboard Command Header */}
      <div className="bg-[#FCFAF6] dark:bg-[#161B18] border-b border-[#E6DFD3] dark:border-[#2B332E] p-3.5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white dark:bg-[#1F2622] border border-[#E6DFD3] dark:border-[#2B332E] shadow-xs flex items-center justify-center p-1 shrink-0 ring-1 ring-[#226144]/20 overflow-hidden">
                <img
                  src="/company-logo.jpg"
                  alt="Company Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-xl font-extrabold text-[#2D2A26] dark:text-[#EAE6DF] tracking-tight">
                    Organization Command Center
                  </h1>
                  <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] uppercase tracking-wider">
                    {currentUser.name} ({currentUser.role === 'tl' ? 'TL' : 'Admin'})
                  </span>
                </div>
                <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] mt-0.5">
                  Full administrative authority to provision Interns & Employees, elevate roles, govern public & private groups, and manage attendance shifts.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsCreateGroupOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>+ Create Group</span>
            </button>

            <button
              onClick={() => setIsInviteUserOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#36493B] hover:bg-[#2A3A2F] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>+ Create User</span>
            </button>

            <button
              onClick={() => setPortalMode('user')}
              className="flex items-center gap-1.5 px-3 py-2 border border-[#DFD6C7] dark:border-[#2B332E] bg-[#F4EFE6] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] text-[#2D2A26] dark:text-[#EAE6DF] text-xs font-bold rounded-xl transition-all cursor-pointer"
              title="Launch employee chat terminal"
            >
              <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#226144] dark:text-emerald-400" />
              <span>User Chat Terminal</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#666055] dark:text-[#9CA89F]" />
            </button>
          </div>
        </div>

        {/* Global Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 mt-4 sm:mt-6">
          <div className="bg-[#FAF7F2] dark:bg-[#111613] border border-[#E6DFD3] dark:border-[#2B332E] rounded-xl p-3.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-[#736B5E] dark:text-[#9CA89F] uppercase tracking-wider block">
              Total Accounts
            </span>
            <div className="text-2xl font-bold mt-1">{totalUsers}</div>
          </div>

          <div className="bg-[#EAF3ED] dark:bg-[#182C21] border border-[#CFE4D7] dark:border-[#284A37] rounded-xl p-3.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-[#226144] dark:text-emerald-300 uppercase tracking-wider block">
              Employees
            </span>
            <div className="text-2xl font-bold text-[#226144] dark:text-emerald-300 mt-1">
              {employeeUsers}
            </div>
          </div>

          <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider block">
              Active Interns
            </span>
            <div className="text-2xl font-bold text-amber-900 dark:text-amber-200 mt-1">
              {internUsers}
            </div>
          </div>

          <div className="bg-[#FAF0ED] dark:bg-rose-950/30 border border-[#F0D5CD] dark:border-rose-800/60 rounded-xl p-3.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 uppercase tracking-wider block">
              De-activated
            </span>
            <div className="text-2xl font-bold text-rose-800 dark:text-rose-200 mt-1">
              {suspendedUsers}
            </div>
          </div>

          <div className="bg-[#F3EFE6] dark:bg-[#1B221E] border border-[#E2D8C6] dark:border-[#2B332E] rounded-xl p-3.5 shadow-2xs">
            <span className="text-[11px] font-semibold text-[#544F45] dark:text-[#C8C3BA] uppercase tracking-wider block">
              Pending Requests
            </span>
            <div className="text-2xl font-bold text-[#226144] dark:text-emerald-400 mt-1">
              {totalPendingAdminRequestsCount}
            </div>
          </div>
        </div>

        {/* Password Changed Live Banner for Admin */}
        {passwordChangedUsers.length > 0 && (
          <div className="mt-4 px-4 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 text-sky-900 dark:text-sky-200 text-xs flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>
                <strong>Password changed</strong> by{' '}
                {passwordChangedUsers.map((u) => u.name).join(', ')} (
                {passwordChangedUsers.length} account{passwordChangedUsers.length > 1 ? 's' : ''}).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAdminTab('members')}
              className="text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
            >
              View in User Management →
            </button>
          </div>
        )}

        {/* Admin Section Navigation Tabs */}
        <div className="flex border-b border-[#E6DFD3] dark:border-[#2B332E] mt-4 sm:mt-6 gap-4 sm:gap-6 text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setAdminTab('members')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'members'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>User Management & Role Promotion</span>
          </button>

          <button
            onClick={() => setAdminTab('groups')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'groups'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Group Chats (Public & Private)</span>
          </button>

          <button
            onClick={() => setAdminTab('calendar')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'calendar'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Shift Attendance & Login Calendar</span>
          </button>

          <button
            onClick={() => {
              if (!activeGroupId) setActiveGroupId('group-admin-helpdesk');
              setAdminTab('admin-chat');
            }}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'admin-chat'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Admin Chat Terminal</span>
          </button>

          <button
            onClick={() => setAdminTab('requests')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'requests'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            <span>Access &amp; QR Requests</span>
            {totalPendingAdminRequestsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#226144] text-white text-[10px]">
                {totalPendingAdminRequestsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setAdminTab('audit')}
            className={`pb-3 flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              adminTab === 'audit'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Audit Ledger</span>
          </button>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="p-3.5 sm:p-6 flex-1 space-y-5">
        {qrBanner && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
              qrBanner.type === 'success'
                ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D] text-[#226144] dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span>{qrBanner.message}</span>
            <button
              type="button"
              onClick={() => setQrBanner(null)}
              className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              title="Dismiss"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {/* 1. LOGIN HOURS CALENDAR VIEW */}
        {adminTab === 'calendar' && <LoginHoursCalendar />}

        {/* 2. USER MANAGEMENT & ROLE PROMOTION VIEW */}
        {adminTab === 'members' && (
          <div className="space-y-4">
            <div className="bg-[#FCFAF6] dark:bg-[#161B18] p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] flex flex-col md:flex-row gap-3 items-center justify-between shadow-2xs">
              <div className="relative w-full md:w-80">
                <Search className="w-3.5 h-3.5 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, username, email, title..."
                  value={searchMember}
                  onChange={(e) => setSearchMember(e.target.value)}
                  className="w-full bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] focus:bg-white dark:focus:bg-[#181E1A] placeholder:text-[#9C9487]"
                />
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto">
                <select
                  value={filterDepartment}
                  onChange={(e) => setFilterDepartment(e.target.value)}
                  className="w-full sm:w-auto text-xs bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg px-2.5 py-2 sm:py-1.5 text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none cursor-pointer"
                >
                  <option value="All">All Departments</option>
                  {departments
                    .filter((d) => d !== 'All')
                    .map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full sm:w-auto text-xs bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg px-2.5 py-2 sm:py-1.5 text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="active">Active (Permitted)</option>
                  <option value="pending">Pending QR Approval</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">De-activated (Suspended)</option>
                </select>

                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full sm:w-auto text-xs bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg px-2.5 py-2 sm:py-1.5 text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none cursor-pointer"
                >
                  <option value="All">All Roles</option>
                  <option value="admin">Administrator</option>
                  <option value="tl">TL (Team Leader)</option>
                  <option value="employee">Employee</option>
                  <option value="intern">Intern</option>
                </select>

                <button
                  onClick={() => setIsInviteUserOpen(true)}
                  className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold rounded-lg shadow-2xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ Create</span>
                </button>
              </div>
            </div>

            {/* Members & Action Table (Desktop) + Cards (Mobile) */}
            <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
              <div className="md:hidden divide-y divide-[#EAE3D6] dark:divide-[#262E29]">
                {filteredUsers.map((user) => {
                  const isCurrent = user.id === currentUser.id;
                  const isSuspended = user.status === 'suspended';

                  return (
                    <div key={`m-${user.id}`} className="p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => setIsChangeProfilePicOpen(true, user)}
                            className="shrink-0 cursor-pointer rounded-full"
                            title={`Change profile picture for ${user.name}`}
                          >
                            <img
                              src={user.avatar}
                              alt={user.name}
                              className={`w-10 h-10 rounded-full object-cover ring-1 ring-[#DCD5C6] dark:ring-[#2E3732] ${
                                isSuspended ? 'grayscale' : ''
                              }`}
                            />
                          </button>
                          <div className="min-w-0">
                            <div className="font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-1.5 flex-wrap">
                              <span className="truncate">{user.name}</span>
                              {isCurrent && (
                                <span className="text-[9px] font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 px-1 rounded border border-[#CFE4D7] dark:border-[#2C523D]">
                                  You
                                </span>
                              )}
                              {user.promotedAt && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 inline-flex items-center gap-0.5">
                                  <Sparkles className="w-2.5 h-2.5" /> Promoted
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F] truncate">
                              {user.employeeId ? `${user.employeeId} • ` : ''}@
                              {user.username || user.email.split('@')[0]}
                            </div>
                            <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F] truncate">
                              {user.email}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${
                            user.role === 'admin'
                              ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                              : user.role === 'tl'
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                              : user.role === 'employee'
                              ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {user.role === 'tl' ? 'TL' : user.role}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#5C554E] dark:text-[#9CA89F] flex items-center justify-between gap-2 flex-wrap">
                        <span>
                          <strong className="text-[#2D2A26] dark:text-[#EAE6DF]">{user.title}</strong> •{' '}
                          {user.department}
                        </span>
                        {user.phone && (
                          <a
                            href={`tel:${user.phone}`}
                            className="font-mono text-[#226144] dark:text-emerald-400 underline"
                          >
                            {user.phone}
                          </a>
                        )}
                      </div>

                      {renderUserStatusBadges(user)}

                      <div className="pt-2 border-t border-[#EAE3D6] dark:border-[#262E29] flex justify-end">
                        {renderUserActionButtons(user, isCurrent, isSuspended)}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5EFE6] dark:bg-[#1E2521] text-[#666055] dark:text-[#9CA89F] font-bold border-b border-[#E6DFD3] dark:border-[#2B332E]">
                    <tr>
                      <th className="py-3 px-4">User Credentials</th>
                      <th className="py-3 px-4">Role Tier</th>
                      <th className="py-3 px-4">Department & Title</th>
                      <th className="py-3 px-4">Account & Password Status</th>
                      <th className="py-3 px-4 text-right">Administrative Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE3D6] dark:divide-[#262E29]">
                    {filteredUsers.map((user) => {
                      const isCurrent = user.id === currentUser.id;
                      const isSuspended = user.status === 'suspended';

                      return (
                        <tr
                          key={user.id}
                          className="hover:bg-[#F9F5EE] dark:hover:bg-[#1A211D] transition-colors"
                        >
                          {/* Member info */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="relative group shrink-0">
                                <img
                                  src={user.avatar}
                                  alt={user.name}
                                  className={`w-9 h-9 rounded-full object-cover ring-1 ring-[#DCD5C6] dark:ring-[#2E3732] shrink-0 group-hover:ring-[#226144] ${
                                    isSuspended ? 'grayscale' : ''
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => setIsChangeProfilePicOpen(true, user)}
                                  className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white cursor-pointer"
                                  title={`Change profile picture for ${user.name}`}
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div>
                                <div className="font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-1.5 flex-wrap">
                                  <span>{user.name}</span>
                                  {isCurrent && (
                                    <span className="text-[9px] font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 px-1 rounded border border-[#CFE4D7] dark:border-[#2C523D]">
                                      You
                                    </span>
                                  )}
                                  {user.promotedAt && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-0.5">
                                      <Sparkles className="w-2.5 h-2.5" /> Promoted
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F] font-mono flex items-center gap-2 mt-0.5 flex-wrap">
                                  {user.employeeId && (
                                    <>
                                      <span className="px-1.5 py-0.2 rounded bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#DFD6C7] dark:border-[#2B332E] text-[10px] font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                                        {user.employeeId}
                                      </span>
                                      <span>•</span>
                                    </>
                                  )}
                                  <span className="text-[#226144] dark:text-emerald-400">
                                    @{user.username || user.email.split('@')[0]}
                                  </span>
                                  <span>•</span>
                                  <span>{user.email}</span>
                                </div>
                                <div className="text-[10px] font-mono text-[#736B5E] dark:text-[#9CA89F] flex items-center gap-1 mt-0.5">
                                  <Phone className="w-2.5 h-2.5 text-[#226144] dark:text-emerald-400" />
                                  {user.phone ? (
                                    <a
                                      href={`tel:${user.phone}`}
                                      className="text-[#226144] dark:text-emerald-400 hover:underline"
                                      title="Dial mobile number"
                                    >
                                      {user.phone}
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setIsEditUserModalOpen(true, user)}
                                      className="text-[#8C8375] hover:text-[#226144] dark:hover:text-emerald-400 hover:underline cursor-pointer italic"
                                    >
                                      + Add mobile
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Role Tier */}
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                                user.role === 'admin'
                                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                                  : user.role === 'tl'
                                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                                  : user.role === 'employee'
                                  ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              {user.role === 'tl' ? 'TL (Team Leader)' : user.role}
                            </span>
                          </td>

                          {/* Department & Title */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF]">
                              {user.title}
                            </div>
                            <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F]">
                              {user.department}
                            </div>
                          </td>

                          {/* Account & Password Changed Status */}
                          <td className="py-3 px-4">{renderUserStatusBadges(user)}</td>

                          {/* Administrative Actions */}
                          <td className="py-3 px-4 text-right">
                            {renderUserActionButtons(user, isCurrent, isSuspended)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. GROUP FORMATION & GOVERNANCE VIEW */}
        {adminTab === 'groups' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold">
                  Organization Group Governance (Admin & TL)
                </h2>
                <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                  Admin & Team Leaders create <strong>Public</strong> groups (open to join) and <strong>Private</strong> groups (users allowed by Admin/TL).
                </p>
              </div>

              <button
                onClick={() => setIsCreateGroupOpen(true)}
                className="self-start sm:self-auto px-3.5 py-2 bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
              >
                <Users className="w-4 h-4" />
                <span>+ Create Group</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map((group) => {
                const isPrivate = group.type === 'private' || group.type === 'direct';
                const isHelpdesk = group.isAdminHelpdesk;
                const createdByTL = isGroupCreatedByTL(group);

                return (
                  <div
                    key={group.id}
                    className="p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#161B18] shadow-2xs flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-sm truncate">
                          {isPrivate ? (
                            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          ) : (
                            <Hash className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0" />
                          )}
                          <span className="truncate">#{group.name}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {createdByTL && (
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              created by TL
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                              isPrivate
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : isHelpdesk
                                ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                                : 'bg-emerald-50 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-emerald-200 dark:border-[#2C523D]'
                            }`}
                          >
                            {group.type}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] mt-2 line-clamp-2 leading-relaxed">
                        {group.description || group.topic || 'Internal organizational group'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between text-xs">
                      <span className="text-[#8C8375] dark:text-[#7E8A82] font-mono">
                        {group.memberIds.length} Permitted Member(s)
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setIsManageMembersOpen(true, group)}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] border border-[#DFD6C7] dark:border-[#2B332E] text-[#226144] dark:text-emerald-300 font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          {isPrivate ? 'Allow Users' : 'Manage'}
                        </button>

                        <button
                          onClick={() => {
                            setActiveGroupId(group.id);
                            setAdminTab('admin-chat');
                          }}
                          className="p-1 rounded-lg text-[#226144] dark:text-emerald-400 hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] transition-colors cursor-pointer"
                          title="Open Channel"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. ADMIN CHAT CONSOLE VIEW */}
        {adminTab === 'admin-chat' && (
          <div
            className={
              isChatFullScreen
                ? 'fixed inset-0 z-40 h-[100dvh] w-full bg-[#FAF7F2] dark:bg-[#111613] overflow-hidden flex'
                : 'h-[calc(100dvh-13rem)] min-h-[420px] max-h-[720px] bg-white dark:bg-[#161B18] rounded-xl sm:rounded-2xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden flex shadow-xs'
            }
          >
            <div className="flex-1 flex flex-col min-w-0">
              <ChatArea />
            </div>
            <MemberInspector />
          </div>
        )}

        {/* 5. ACCESS & QR APPROVAL REQUESTS */}
        {adminTab === 'requests' && (
          <div className="space-y-6">
            {/* QR Onboarding Queue */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                    <span>Pending QR Employee Registrations</span>
                    {pendingQrOnboarding.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#226144] text-white">
                        {pendingQrOnboarding.length} pending
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                    Verify mobile-bound ECDSA/WebAuthn device details and approve new employees into default chat channels.
                  </p>
                </div>
              </div>

              <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
                {qrOnboardingRequests.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8C8375]">
                    No QR registration onboarding requests found.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E6DFD3] dark:divide-[#2B332E]">
                    {qrOnboardingRequests.map((req) => (
                      <div
                        key={req.requestId}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold">{req.employeeName}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#DFD6C7] dark:border-[#2B332E]">
                              {req.employeeId}
                            </span>
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                              {req.role}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F] flex flex-wrap gap-x-2">
                            <span>{req.designation}</span>
                            <span>•</span>
                            <span className="font-mono">{req.email}</span>
                            <span>•</span>
                            <span>
                              Device:{' '}
                              {req.deviceRegistered
                                ? `${req.deviceName || 'Mobile'} (${req.deviceAuthType || 'ECDSA'})`
                                : 'Not bound yet'}
                            </span>
                          </div>
                          {req.rejectionReason && (
                            <div className="text-[11px] text-rose-700 dark:text-rose-300">
                              Reason: {req.rejectionReason}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleInspectQrDetail(req)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD6C7] dark:border-[#2B332E] bg-[#FAF7F2] dark:bg-[#1E2521] text-xs font-bold cursor-pointer hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A]"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>

                          {req.requestStatus === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => runQrAction(() => approveQrOnboarding(req.requestId))}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setQrRejectModal({
                                    id: req.requestId,
                                    targetType: 'onboarding',
                                    reason: '',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 text-rose-800 dark:text-rose-200 text-xs font-bold cursor-pointer"
                              >
                                <XIcon className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                req.requestStatus === 'APPROVED'
                                  ? 'bg-emerald-100 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                                  : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                              }`}
                            >
                              {req.requestStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Unauthorized Mobile Device Login Requests */}
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                  <span>Unauthorized Mobile Device Login Requests</span>
                </h2>
                <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                  Review login attempts from an unrecognized mobile device that requested replacement approval.
                </p>
              </div>

              <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
                {deviceLoginRequests.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8C8375]">
                    No unrecognized device login requests.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E6DFD3] dark:divide-[#2B332E]">
                    {deviceLoginRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold">{req.employeeName}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#DFD6C7] dark:border-[#2B332E]">
                              {req.employeeId}
                            </span>
                            <span className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
                              {req.deviceName} ({req.deviceType} · {req.authType})
                            </span>
                          </div>
                          <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F]">
                            Key Preview: <span className="font-mono">{req.credentialIdPreview}</span> ·{' '}
                            {new Date(req.requestedAt).toLocaleString()}
                          </div>
                          {req.reason && (
                            <div className="text-[11px] text-[#8C8375] italic">"{req.reason}"</div>
                          )}
                          {req.reviewNotes && (
                            <div className="text-[11px] text-[#5C554E] dark:text-[#9CA89F]">
                              Review Note: {req.reviewNotes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {req.requestStatus === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => runQrAction(() => approveDeviceLogin(req.id))}
                                className="px-3 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs cursor-pointer"
                              >
                                Approve Device
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setQrRejectModal({
                                    id: req.id,
                                    targetType: 'device-login',
                                    reason: '',
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 text-rose-800 dark:text-rose-200 font-bold text-xs cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                req.requestStatus === 'APPROVED'
                                  ? 'bg-emerald-100 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                                  : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                              }`}
                            >
                              {req.requestStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Device Reset / Rebind Requests */}
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                  <span>Mobile Device Reset &amp; Rebind Requests</span>
                </h2>
                <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                  Employees requesting a one-time QR code to bind a lost or replacement mobile device.
                </p>
              </div>

              <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
                {deviceResetRequests.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#8C8375]">
                    No mobile device reset requests.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E6DFD3] dark:divide-[#2B332E]">
                    {deviceResetRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold">{req.employeeName}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#DFD6C7] dark:border-[#2B332E]">
                              {req.employeeId}
                            </span>
                            <span className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
                              {req.email}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F]">
                            Reason: "{req.reason}" · {new Date(req.requestedAt).toLocaleString()}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {req.requestStatus === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveDeviceReset(req.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs cursor-pointer"
                              >
                                Approve &amp; Issue QR
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  runQrAction(() =>
                                    rejectDeviceReset(req.id, 'Rejected by administrator.')
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 text-rose-800 dark:text-rose-200 font-bold text-xs cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <>
                              {req.requestStatus === 'APPROVED' &&
                                !req.resetUsed &&
                                (req.rebindQrImage || req.rebindUrl) && (
                                  <button
                                    type="button"
                                    onClick={() => setRebindQrModal(req)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-xs font-bold cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                    <span>View QR</span>
                                  </button>
                                )}
                              <span
                                className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                  req.requestStatus === 'APPROVED'
                                    ? 'bg-emerald-100 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                                    : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                                }`}
                              >
                                {req.resetUsed ? 'USED' : req.requestStatus}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Existing Private Group Permission Requests */}
            <div className="space-y-3">
              <div>
                <h2 className="text-sm font-bold">Private Group Permission Requests</h2>
                <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                  Review and approve or reject user requests to join restricted private group chats.
                </p>
              </div>

            <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
              {requests.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#8C8375]">
                  No pending private group access requests.
                </div>
              ) : (
                <div className="divide-y divide-[#E6DFD3] dark:divide-[#2B332E]">
                  {requests.map((req) => {
                    const reqUser = users.find((u) => u.id === req.userId);
                    const reqGroup = groups.find((g) => g.id === req.groupId);

                    return (
                      <div key={req.id} className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={
                              reqUser?.avatar ||
                              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                            }
                            alt={reqUser?.name}
                            className="w-9 h-9 rounded-full object-cover shrink-0"
                          />
                          <div>
                            <div className="text-xs font-bold">
                              {reqUser?.name} ({reqUser?.role.toUpperCase()})
                            </div>
                            <div className="text-[11px] text-[#736B5E] dark:text-[#9CA89F]">
                              Requesting access to:{' '}
                              <strong>#{reqGroup?.name || 'Private Channel'}</strong>
                            </div>
                            {req.note && (
                              <div className="text-[11px] text-[#8C8375] italic mt-0.5">
                                "{req.note}"
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {req.status === 'pending' ? (
                            <>
                              <button
                                onClick={() => handleAccessRequest(req.id, true)}
                                className="px-3 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs transition-colors cursor-pointer"
                              >
                                Allow Access
                              </button>
                              <button
                                onClick={() => handleAccessRequest(req.id, false)}
                                className="px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 text-rose-800 dark:text-rose-200 font-bold text-xs transition-colors cursor-pointer"
                              >
                                Deny
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-xs font-bold px-2 py-1 rounded uppercase ${
                                req.status === 'approved'
                                  ? 'bg-emerald-100 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                                  : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                              }`}
                            >
                              {req.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            </div>
          </div>
        )}

        {/* 6. AUDIT TRAIL VIEW */}
        {adminTab === 'audit' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-sm font-bold">Immutable Administrative Audit Ledger</h2>
              <p className="text-xs text-[#666055] dark:text-[#9CA89F]">
                Complete history of user provisioning, password changes, role promotions, access grants, and deletions.
              </p>
            </div>

            <div className="bg-[#FCFAF6] dark:bg-[#161B18] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden shadow-2xs">
              <div className="md:hidden divide-y divide-[#EAE3D6] dark:divide-[#262E29]">
                {auditLogs.map((log) => (
                  <div key={`m-audit-${log.id}`} className="p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                          log.action === 'PASSWORD_CHANGED'
                            ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200'
                            : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                        }`}
                      >
                        {log.action}
                      </span>
                      <span className="text-[#8C8375] text-[10px] font-mono">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF]">
                      {users.find((u) => u.id === log.actorId)?.name || log.actorId}
                    </div>
                    <div className="text-[#5C554E] dark:text-[#9CA89F] break-words">
                      {log.target}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#F5EFE6] dark:bg-[#1E2521] text-[#666055] dark:text-[#9CA89F] font-bold border-b border-[#E6DFD3] dark:border-[#2B332E]">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Operation</th>
                      <th className="py-3 px-4">Actor</th>
                      <th className="py-3 px-4">Target Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE3D6] dark:divide-[#262E29]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F9F5EE] dark:hover:bg-[#1A211D]">
                        <td className="py-2.5 px-4 text-[#8C8375] text-[11px]">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                              log.action === 'PASSWORD_CHANGED'
                                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200'
                                : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-sans text-xs font-semibold">
                          {users.find((u) => u.id === log.actorId)?.name || log.actorId}
                        </td>
                        <td className="py-2.5 px-4 font-sans text-xs text-[#5C554E] dark:text-[#9CA89F]">
                          {log.target}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>

      <PromoteModal />
      <EditUserModal />
      <DeleteUserModal />
      <QrOnboardingDetailsModal detail={qrDetailsModal} onClose={() => setQrDetailsModal(null)} />
      <QrRejectReasonModal
        isOpen={Boolean(qrRejectModal)}
        reason={qrRejectModal?.reason || ''}
        onReasonChange={(val) =>
          setQrRejectModal((prev) => (prev ? { ...prev, reason: val } : prev))
        }
        onClose={() => setQrRejectModal(null)}
        onSubmit={handleQrRejectSubmit}
      />
      <DeviceRebindQrModal rebindInfo={rebindQrModal} onClose={() => setRebindQrModal(null)} />
    </div>
  );
};
