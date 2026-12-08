import React, { useEffect, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  X,
  Mail,
  Phone,
  PhoneCall,
  Video,
  Building2,
  Briefcase,
  Clock,
  Calendar,
  Shield,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Check,
  Pencil,
  KeyRound,
  Camera,
  Smartphone,
} from 'lucide-react';
import type { UserRole } from '../../types';

const ROLE_DISPLAY: Record<UserRole, { label: string; badgeClass: string }> = {
  admin: {
    label: 'ADMIN',
    badgeClass:
      'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  },
  tl: {
    label: 'TL (Team Leader)',
    badgeClass:
      'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
  },
  employee: {
    label: 'EMPLOYEE',
    badgeClass:
      'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]',
  },
  intern: {
    label: 'INTERN',
    badgeClass:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  moderator: {
    label: 'MODERATOR',
    badgeClass:
      'bg-[#EAE2D3] dark:bg-[#222B25] text-[#544F45] dark:text-[#C8C3BA] border-[#DFD6C7] dark:border-[#2E3732]',
  },
};

export const UserProfileModal: React.FC = () => {
  const {
    profileUser,
    closeUserProfile,
    currentUser,
    startDirectMessage,
    startCall,
    updateUser,
    setIsChangePasswordOpen,
    setIsChangeProfilePicOpen,
    setIsSecurityDeviceModalOpen,
  } = useChat();

  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');

  useEffect(() => {
    if (profileUser) {
      setPhoneInput(profileUser.phone || '');
      setIsEditingPhone(false);
    }
  }, [profileUser]);

  useEffect(() => {
    if (!profileUser) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeUserProfile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profileUser, closeUserProfile]);

  if (!profileUser) return null;

  const roleStyle = ROLE_DISPLAY[profileUser.role] || ROLE_DISPLAY.employee;
  const isSelf = profileUser.id === currentUser.id;
  const isSuspended = profileUser.status === 'suspended';

  const getPresenceDot = (presence: string) => {
    switch (presence) {
      case 'online':
        return { color: 'bg-[#226144]', text: 'Online' };
      case 'busy':
        return { color: 'bg-amber-500', text: 'Busy' };
      case 'away':
        return { color: 'bg-stone-400', text: 'Away' };
      default:
        return { color: 'bg-stone-400', text: 'Offline' };
    }
  };

  const presenceInfo = getPresenceDot(profileUser.presence);

  const formattedJoined = profileUser.joinedAt
    ? new Date(profileUser.joinedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'N/A';

  const handleStartDM = async () => {
    await startDirectMessage(profileUser.id);
    closeUserProfile();
  };

  const handleVoiceCall = async () => {
    const target = profileUser;
    closeUserProfile();
    await startCall(target, 'audio');
  };

  const handleVideoCall = async () => {
    const target = profileUser;
    closeUserProfile();
    await startCall(target, 'video');
  };

  const handleSavePhone = async () => {
    await updateUser(profileUser.id, { phone: phoneInput.trim() });
    setIsEditingPhone(false);
  };

  return (
    <div
      onClick={closeUserProfile}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/45 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${profileUser.name} profile`}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-2xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-md max-h-[92dvh] overflow-y-auto text-[#2D2A26] dark:text-[#EAE6DF]"
      >
        {/* Top Banner + Close Button */}
        <div className="relative h-20 bg-gradient-to-r from-[#226144] to-[#2F7C57] dark:from-[#1A3D2C] dark:to-[#22523B] px-5 pt-3 flex justify-end items-start">
          <button
            type="button"
            onClick={closeUserProfile}
            aria-label="Close profile popup"
            className="p-1.5 rounded-lg bg-black/20 hover:bg-black/35 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Avatar & Identity Header */}
        <div className="px-6 pb-6 -mt-10">
          <div className="flex items-end justify-between gap-3">
            <div className="relative group">
              <img
                src={
                  profileUser.avatar ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200'
                }
                alt={profileUser.name}
                className={`w-20 h-20 rounded-full object-cover ring-4 ring-[#FCFAF6] dark:ring-[#181D1A] shadow-md bg-white ${
                  isSuspended ? 'grayscale' : ''
                }`}
              />
              {isSelf && (
                <button
                  type="button"
                  onClick={() => {
                    const self = currentUser;
                    closeUserProfile();
                    setIsChangeProfilePicOpen(true, self);
                  }}
                  aria-label="Change profile picture"
                  title="Change profile picture"
                  className="absolute inset-0 rounded-full bg-black/45 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Camera className="w-5 h-5" />
                </button>
              )}
              <span
                className={`absolute bottom-1 right-1 w-4 h-4 rounded-full ring-2 ring-[#FCFAF6] dark:ring-[#181D1A] ${
                  isSuspended ? 'bg-rose-500' : presenceInfo.color
                }`}
                title={isSuspended ? 'Suspended' : presenceInfo.text}
              />
            </div>

            <div className="flex items-center gap-1.5 pb-1">
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wide ${roleStyle.badgeClass}`}
              >
                {roleStyle.label}
              </span>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-[#2D2A26] dark:text-[#EAE6DF] leading-tight">
                {profileUser.name}
              </h2>
              {isSelf && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                  You
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-[#736B5E] dark:text-[#9CA89F] mt-0.5">
              @{profileUser.username || profileUser.email.split('@')[0]}
            </p>
            <p className="text-xs font-semibold text-[#226144] dark:text-emerald-400 mt-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>{profileUser.title || 'Team Member'}</span>
            </p>
          </div>

          {/* Status & Presence Pills */}
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E]">
              <span className={`w-2 h-2 rounded-full ${isSuspended ? 'bg-rose-500' : presenceInfo.color}`} />
              <span>{isSuspended ? 'Deactivated' : presenceInfo.text}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                profileUser.status === 'active'
                  ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              {profileUser.status === 'active' ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <AlertCircle className="w-3 h-3" />
              )}
              <span className="capitalize">{profileUser.status} Account</span>
            </span>
          </div>

          {/* Profile Details Grid */}
          <div className="mt-4 bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] rounded-xl p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Shield className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Role</span>
              </span>
              <span className="font-bold text-right">{roleStyle.label}</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Briefcase className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Designation</span>
              </span>
              <span className="font-semibold text-right">{profileUser.title || '—'}</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Building2 className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Department</span>
              </span>
              <span className="font-semibold text-right">{profileUser.department || '—'}</span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Mail className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Email</span>
              </span>
              <span className="font-mono text-[11px] truncate max-w-[220px] text-right">
                {profileUser.email}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Phone className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Mobile Number</span>
              </span>
              {isEditingPhone && isSelf ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-36 bg-white dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-lg px-2 py-1 text-[11px] font-mono focus:outline-none focus:border-[#226144]"
                  />
                  <button
                    type="button"
                    onClick={handleSavePhone}
                    className="p-1 rounded-lg bg-[#226144] text-white hover:bg-[#1B4D36] cursor-pointer"
                    title="Save mobile number"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {profileUser.phone ? (
                    <a
                      href={`tel:${profileUser.phone}`}
                      className="font-mono text-[11px] text-[#226144] dark:text-emerald-400 hover:underline text-right"
                      title="Dial mobile number"
                    >
                      {profileUser.phone}
                    </a>
                  ) : (
                    <span className="text-[11px] italic text-[#8C8375]">Not added</span>
                  )}
                  {isSelf && (
                    <button
                      type="button"
                      onClick={() => setIsEditingPhone(true)}
                      className="text-[10px] font-bold text-[#226144] dark:text-emerald-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      title="Add or update mobile number"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                      <span>{profileUser.phone ? 'Edit' : 'Add'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {profileUser.shiftHours && (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                  <Clock className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                  <span>Shift Hours</span>
                </span>
                <span className="font-medium text-right">{profileUser.shiftHours}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                <Calendar className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span>Joined</span>
              </span>
              <span className="font-medium text-right">{formattedJoined}</span>
            </div>

            {profileUser.lastLogin && (
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                  <Clock className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                  <span>Last Login</span>
                </span>
                <span className="font-mono text-[11px] text-right">{profileUser.lastLogin}</span>
              </div>
            )}

            {isSelf && (
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#E6DFD3] dark:border-[#2B332E]">
                <span className="flex items-center gap-1.5 text-[#736B5E] dark:text-[#9CA89F]">
                  <KeyRound className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                  <span>Password</span>
                </span>
                <span
                  className={`font-bold text-[11px] text-right ${
                    profileUser.passwordChanged
                      ? 'text-[#226144] dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {profileUser.passwordChanged ? 'Updated' : 'Initial password active'}
                </span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            {isSelf && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    closeUserProfile();
                    setIsChangePasswordOpen(true);
                  }}
                  className="flex-1 min-w-[140px] py-2 px-3.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Change Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const self = currentUser;
                    closeUserProfile();
                    setIsChangeProfilePicOpen(true, self);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Change profile photo"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeUserProfile();
                    setIsSecurityDeviceModalOpen(true);
                  }}
                  className="py-2 px-3 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Device & QR Security"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>QR</span>
                </button>
              </>
            )}
            {!isSelf && profileUser.status === 'active' && (
              <>
                <button
                  type="button"
                  onClick={handleVoiceCall}
                  className="py-2 px-3 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Start Voice Call"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Call</span>
                </button>
                <button
                  type="button"
                  onClick={handleVideoCall}
                  className="py-2 px-3 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Start Video Call"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Video</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartDM}
                  className="flex-1 py-2 px-3.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Message</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={closeUserProfile}
              className="py-2 px-4 rounded-xl bg-[#EFE9DF] dark:bg-[#222B25] hover:bg-[#E4DCCE] dark:hover:bg-[#2B362F] text-[#2D2A26] dark:text-[#EAE6DF] text-xs font-bold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
