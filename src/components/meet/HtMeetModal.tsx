import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Hand,
  Link2,
  Lock,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  Pin,
  PinOff,
  Plus,
  Power,
  Send,
  Shield,
  Trash2,
  Unlock,
  UserMinus,
  Users,
  Video,
  VideoOff,
  VolumeX,
  X,
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { useHtMeet } from '../../hooks/useHtMeet';
import type { HtMeetingParticipant } from '../../types';

function formatScheduledDateTime(iso?: string | null): string {
  if (!iso) return 'Scheduled link (Host starts when ready)';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Scheduled';
  return d.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function extractMeetCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://') || trimmed.includes('meet=')) {
      const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://ht.local/${trimmed.replace(/^\/+/, '')}`);
      const param = parsed.searchParams.get('meet');
      if (param) return param.trim();
    }
  } catch {
    // fallback to trimmed raw code
  }
  return trimmed;
}

function formatMeetTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface VideoTileProps {
  participant: HtMeetingParticipant;
  stream: MediaStream | null;
  isSelf: boolean;
  isPinned: boolean;
  compact?: boolean;
  onTogglePin: (userId: string) => void;
}

const RemoteAudioPlayer: React.FC<{ stream: MediaStream }> = ({ stream }) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.srcObject = stream;
    el.play().catch(() => {});
  }, [stream]);

  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
};

const VideoTile: React.FC<VideoTileProps> = ({
  participant,
  stream,
  isSelf,
  isPinned,
  compact = false,
  onTogglePin,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasLiveVideoTrack = Boolean(
    stream && stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );
  const showVideoElement =
    Boolean(stream) && (!participant.cameraOff || participant.screenSharing) && hasLiveVideoTrack;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.srcObject = stream || null;
    if (stream) {
      el.play().catch(() => {});
    }
  }, [stream, showVideoElement]);

  return (
    <div
      className={`relative w-full h-full rounded-2xl overflow-hidden bg-[#17211C] border transition-all flex items-center justify-center ${
        participant.handRaised
          ? 'border-amber-400/80 ring-2 ring-amber-400/30'
          : participant.screenSharing
          ? 'border-emerald-400/70'
          : 'border-white/10'
      } ${compact ? 'min-h-[110px]' : 'min-h-[170px] sm:min-h-[220px]'}`}
    >
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full ${
            participant.screenSharing
              ? 'object-contain bg-black'
              : `object-cover ${isSelf ? '-scale-x-100' : ''}`
          } ${showVideoElement ? 'opacity-100' : 'opacity-0 absolute inset-0 pointer-events-none'}`}
        />
      )}

      {!showVideoElement && (
        <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
          <div className="relative">
            <img
              src={
                participant.avatar ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
              }
              alt={participant.name}
              className={`${
                compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-20 sm:h-20'
              } rounded-full object-cover ring-2 ring-emerald-400/40 bg-[#223029]`}
            />
            {!participant.micMuted && (
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-[#17211C]" />
            )}
          </div>
          {!compact && (
            <div className="text-xs text-white/75 font-medium truncate max-w-[180px]">
              {participant.title || participant.role.toUpperCase()}
            </div>
          )}
        </div>
      )}

      {/* Raised Hand Pill */}
      {participant.handRaised && (
        <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-amber-500 text-stone-950 text-[10px] font-extrabold flex items-center gap-1 shadow-md">
          <Hand className="w-3 h-3" />
          <span className={compact ? 'hidden sm:inline' : ''}>Hand Raised</span>
        </div>
      )}

      {/* Pin Toggle */}
      <button
        type="button"
        onClick={() => onTogglePin(participant.userId)}
        className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/50 hover:bg-black/75 text-white/85 hover:text-white border border-white/10 transition-colors cursor-pointer"
        title={isPinned ? 'Unpin tile' : 'Pin tile to spotlight'}
      >
        {isPinned ? <PinOff className="w-3.5 h-3.5 text-emerald-300" /> : <Pin className="w-3.5 h-3.5" />}
      </button>

      {/* Bottom Name & Mic Overlay */}
      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 min-w-0 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-xs text-[11px] font-bold text-white">
          <span className="truncate">
            {participant.name}
            {isSelf ? ' (You)' : ''}
          </span>
          {participant.host && (
            <span className="px-1.5 py-0.2 rounded bg-[#226144] text-emerald-200 text-[9px] uppercase shrink-0">
              Host
            </span>
          )}
          {participant.screenSharing && (
            <span className="px-1.5 py-0.2 rounded bg-sky-600 text-white text-[9px] uppercase shrink-0">
              Presenting
            </span>
          )}
        </div>

        <span
          className={`p-1.5 rounded-full shrink-0 ${
            participant.micMuted
              ? 'bg-rose-600/90 text-white'
              : 'bg-black/55 text-emerald-300'
          }`}
        >
          {participant.micMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
        </span>
      </div>
    </div>
  );
};

export const HtMeetModal: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    groups,
    activeGroup,
    isHtMeetOpen,
    htMeetTargetCode,
    htMeetDefaultTitle,
    htMeetGroupId,
    closeHtMeet,
  } = useChat();

  const [isMinimized, setIsMinimized] = useState(false);
  const [sidePanel, setSidePanel] = useState<'none' | 'people' | 'chat'>('none');
  const [pinnedUserId, setPinnedUserId] = useState<string | null>(null);
  const [hostMenuOpen, setHostMenuOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInviteKey, setCopiedInviteKey] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState('');
  const [seenChatCount, setSeenChatCount] = useState(0);
  const [createMode, setCreateMode] = useState<'instant' | 'link' | 'schedule'>('instant');
  const [scheduleDateTime, setScheduleDateTime] = useState('');
  const [scheduleDuration, setScheduleDuration] = useState<number>(30);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const meet = useHtMeet({
    isOpen: isHtMeetOpen,
    isMinimized,
    currentUserId: currentUser.id,
    initialJoinCode: htMeetTargetCode,
    defaultTitle: htMeetDefaultTitle,
    defaultGroupId: htMeetGroupId,
  });

  useEffect(() => {
    if (isHtMeetOpen) {
      const preferred =
        htMeetGroupId ||
        activeGroup?.id ||
        groups.find((g) => g.type === 'public' && !g.isAdminHelpdesk)?.id ||
        '';
      setSelectedGroupId(preferred);
    }
  }, [isHtMeetOpen, htMeetGroupId, activeGroup?.id, groups]);

  useEffect(() => {
    if (!isHtMeetOpen && !meet.room) {
      setIsMinimized(false);
      setSidePanel('none');
      setPinnedUserId(null);
      setHostMenuOpen(false);
      setLeaveConfirmOpen(false);
    }
  }, [isHtMeetOpen, meet.room]);

  useEffect(() => {
    const el = previewVideoRef.current;
    if (!el) return;
    el.muted = true;
    el.srcObject = meet.previewStream || null;
    if (meet.previewStream) {
      el.play().catch(() => {});
    }
  }, [meet.previewStream, meet.room, isHtMeetOpen, meet.cameraOff]);

  useEffect(() => {
    if (sidePanel === 'chat' && meet.room) {
      setSeenChatCount(meet.room.messages.length);
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [sidePanel, meet.room?.messages.length]);

  const sortedParticipants = useMemo(() => {
    const list = meet.room?.participants || [];
    return [...list].sort((a, b) => {
      if (a.userId === currentUser.id) return -1;
      if (b.userId === currentUser.id) return 1;
      if (a.screenSharing !== b.screenSharing) return a.screenSharing ? -1 : 1;
      if (a.handRaised !== b.handRaised) return a.handRaised ? -1 : 1;
      if (a.host !== b.host) return a.host ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [meet.room?.participants, currentUser.id]);

  if (!isHtMeetOpen && !meet.room) return null;

  const publicChannels = groups.filter((g) => g.type === 'public' && !g.isAdminHelpdesk);
  const selectedChannel = groups.find((g) => g.id === selectedGroupId) || null;
  const isSelectedPublicChat = Boolean(
    selectedChannel && selectedChannel.type === 'public' && !selectedChannel.isAdminHelpdesk
  );
  const canCreateMeet = isAdmin || isSelectedPublicChat;
  const isActualHost = Boolean(meet.room && meet.room.hostId === currentUser.id);
  const isHostOrAdmin = Boolean(isActualHost || isAdmin);
  const canScreenShare =
    typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getDisplayMedia);
  const unreadChatCount =
    sidePanel === 'chat' || !meet.room
      ? 0
      : Math.max(0, meet.room.messages.length - seenChatCount);

  const copyInviteByCode = async (meetingCode: string) => {
    const inviteUrl = `${window.location.origin}/?meet=${encodeURIComponent(meetingCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInviteKey(meetingCode);
      setTimeout(() => {
        setCopiedInviteKey((prev) => (prev === meetingCode ? null : prev));
      }, 2000);
    } catch {
      meet.setBanner({ type: 'info', message: `Share invite link: ${inviteUrl}` });
    }
  };

  const copyMeetInvite = async () => {
    if (!meet.room) return;
    const inviteUrl = `${window.location.origin}/?meet=${encodeURIComponent(meet.room.meetingCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      meet.setBanner({ type: 'info', message: `Share code: ${meet.room.meetingCode}` });
    }
  };

  const handleLeaveButtonClick = async () => {
    if (isHostOrAdmin && (meet.room?.activeParticipantCount || 0) > 1) {
      setIsMinimized(false);
      setLeaveConfirmOpen(true);
      return;
    }
    await meet.leaveCurrentMeeting(isActualHost);
    closeHtMeet();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateMeet) return;
    const effectiveGroupId = selectedGroupId || null;
    if (createMode === 'instant') {
      await meet.startNewMeeting(meet.createTitleInput, effectiveGroupId);
      return;
    }
    if (createMode === 'link') {
      await meet.createMeetingLinkOrSchedule({
        title: meet.createTitleInput,
        groupId: effectiveGroupId,
        createLinkOnly: true,
      });
      return;
    }
    if (!scheduleDateTime) {
      meet.setBanner({ type: 'error', message: 'Please pick a future date and time for this HT Meet.' });
      return;
    }
    const parsed = new Date(scheduleDateTime);
    if (Number.isNaN(parsed.getTime())) {
      meet.setBanner({ type: 'error', message: 'Invalid date and time selected.' });
      return;
    }
    await meet.createMeetingLinkOrSchedule({
      title: meet.createTitleInput,
      groupId: effectiveGroupId,
      scheduledFor: parsed.toISOString(),
      durationMinutes: scheduleDuration,
      createLinkOnly: false,
    });
  };

  const handleCloseShell = async () => {
    if (meet.room) {
      setIsMinimized(true);
    } else {
      closeHtMeet();
    }
  };

  // Minimized floating HT Meet bar (keeps call live while browsing chats)
  if (meet.room && isMinimized) {
    return (
      <div className="fixed bottom-3 inset-x-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 bg-[#15241C] text-white border border-[#2C523D] rounded-2xl shadow-2xl px-3.5 py-2.5 flex items-center justify-between sm:justify-start gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#226144] flex items-center justify-center shrink-0">
            <Video className="w-4 h-4 text-emerald-200 animate-pulse" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate max-w-[150px] sm:max-w-[180px]">
              HT Meet • {meet.room.title}
            </div>
            <div className="text-[10px] font-mono text-emerald-300">
              {formatMeetTimer(meet.durationSeconds)} • {sortedParticipants.length} active
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={meet.toggleMic}
            className={`p-2 rounded-full cursor-pointer ${
              meet.micMuted ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
            title={meet.micMuted ? 'Unmute Mic' : 'Mute Mic'}
          >
            {meet.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="p-2 rounded-full bg-[#226144] hover:bg-[#1B4D36] text-white cursor-pointer"
            title="Expand HT Meet"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleLeaveButtonClick}
            className="p-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            title="Leave HT Meet"
          >
            <PhoneOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Stage 1: HT Meet Lobby & Green Room ("Ready to join?")
  if (!meet.room) {
    const previewVideoActive = Boolean(
      meet.previewStream &&
        !meet.cameraOff &&
        meet.previewStream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
    );

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="HT Meet Video Conferencing"
          className="bg-[#FCFAF6] dark:bg-[#161B18] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[93dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]"
        >
          {/* Lobby Header */}
          <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E8] dark:bg-[#1E2521] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#226144] text-white flex items-center justify-center shadow-xs shrink-0">
                <Video className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold tracking-tight">HT Meet</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                    HD Video &amp; Screen Share
                  </span>
                </div>
                <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] truncate">
                  {canCreateMeet
                    ? 'Start an instant video meeting, create a shareable link, or schedule for later.'
                    : 'Join an active team HT Meet session using a code or the directory.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseShell}
              className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] cursor-pointer shrink-0"
              aria-label="Close HT Meet"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Lobby Body */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
            {meet.banner && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                  meet.banner.type === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                    : meet.banner.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D] text-[#226144] dark:text-emerald-200'
                }`}
              >
                <span>{meet.banner.message}</span>
                <button type="button" onClick={() => meet.setBanner(null)} className="cursor-pointer shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {meet.mediaNotice && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                {meet.mediaNotice}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Green Room Camera Preview + Start Meet */}
              <div className="lg:col-span-7 space-y-4">
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#121915] border border-[#2C4638] flex items-center justify-center">
                  <video
                    ref={previewVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover -scale-x-100 ${
                      previewVideoActive ? 'opacity-100' : 'opacity-0 absolute inset-0 pointer-events-none'
                    }`}
                  />
                  {!previewVideoActive && (
                    <div className="flex flex-col items-center gap-2 text-white">
                      <img
                        src={currentUser.avatar}
                        alt={currentUser.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-emerald-400/50"
                      />
                      <span className="text-xs font-semibold text-white/80">
                        {meet.cameraOff ? 'Camera is off' : 'Preview ready'}
                      </span>
                    </div>
                  )}

                  {/* Preview Controls */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-xs">
                    <button
                      type="button"
                      onClick={meet.toggleMic}
                      className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                        meet.micMuted
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/15 hover:bg-white/25 text-white'
                      }`}
                      title={meet.micMuted ? 'Turn mic on' : 'Turn mic off'}
                    >
                      {meet.micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={meet.toggleCam}
                      className={`p-2.5 rounded-full transition-colors cursor-pointer ${
                        meet.cameraOff
                          ? 'bg-rose-600 text-white'
                          : 'bg-white/15 hover:bg-white/25 text-white'
                      }`}
                      title={meet.cameraOff ? 'Turn camera on' : 'Turn camera off'}
                    >
                      {meet.cameraOff ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Mandatory Microphone & Camera Permission Status Bar */}
                <div
                  className={`p-3 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    meet.hasMediaPermissions
                      ? 'bg-[#EAF3ED] dark:bg-[#192E22] border-[#CFE4D7] dark:border-[#2C523D] text-[#1E4F38] dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold flex items-center gap-2 flex-wrap">
                      <span>Device Permissions Required Before Joining:</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          meet.micPermission === 'granted'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        <Mic className="w-2.5 h-2.5" />
                        Mic: {meet.micPermission === 'granted' ? 'Allowed' : meet.micPermission === 'checking' ? 'Checking...' : 'Required'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          meet.camPermission === 'granted'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        <Video className="w-2.5 h-2.5" />
                        Video: {meet.camPermission === 'granted' ? 'Allowed' : meet.camPermission === 'checking' ? 'Checking...' : 'Required'}
                      </span>
                    </div>
                    {!meet.hasMediaPermissions && (
                      <p className="text-[11px] opacity-90">
                        Grant browser permission for both microphone and camera to enable joining or starting a call.
                      </p>
                    )}
                  </div>
                  {!meet.hasMediaPermissions && (
                    <button
                      type="button"
                      onClick={() => meet.requestMediaPermissions()}
                      className="px-3 py-1.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-[11px] font-bold shrink-0 cursor-pointer shadow-xs"
                    >
                      Allow Mic &amp; Camera
                    </button>
                  )}
                </div>

                {/* Channel Context Selector + Create / Link / Schedule Panel */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="htMeetChannelSelect" className="text-[11px] font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                        Chat / Channel Context
                      </label>
                      <span className="text-[10px] font-semibold text-[#736B5E] dark:text-[#9CA89F]">
                        {isSelectedPublicChat
                          ? 'Public Chat (Anyone can host)'
                          : isAdmin
                          ? 'Private / Admin Chat (Admin & TL)'
                          : 'Restricted Chat (Admin & TL only)'}
                      </span>
                    </div>
                    <select
                      id="htMeetChannelSelect"
                      value={selectedGroupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                      className="w-full bg-[#FCFAF6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                    >
                      {isAdmin && <option value="">Organization-Wide HT Meet (Admin / TL)</option>}
                      {groups
                        .filter((g) => isAdmin || g.type === 'public' || g.id === selectedGroupId)
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.isAdminHelpdesk
                              ? 'Chat with Admin (Admin / TL only)'
                              : g.type === 'public'
                              ? `#${g.name} (Public Chat — anyone can host)`
                              : g.type === 'direct'
                              ? `Direct Chat: ${g.name} (Admin / TL only)`
                              : `#${g.name} (Private Chat — Admin / TL only)`}
                          </option>
                        ))}
                    </select>
                  </div>

                  {canCreateMeet ? (
                    <div className="space-y-3">
                      <form
                        onSubmit={handleCreateSubmit}
                        className="p-4 rounded-2xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                            Create or Schedule HT Meet
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300">
                            {isSelectedPublicChat ? 'Public Chat Host' : 'Admin / TL Host'}
                          </span>
                        </div>

                        {/* 3 Create Modes */}
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EFE8DA] dark:bg-[#141916] border border-[#DFD6C7] dark:border-[#2B332E]">
                          <button
                            type="button"
                            onClick={() => setCreateMode('instant')}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              createMode === 'instant'
                                ? 'bg-[#226144] text-white shadow-xs'
                                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white'
                            }`}
                          >
                            <Video className="w-3.5 h-3.5 shrink-0" />
                            <span>Instant</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setCreateMode('link')}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              createMode === 'link'
                                ? 'bg-[#226144] text-white shadow-xs'
                                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white'
                            }`}
                          >
                            <Link2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Create Link</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCreateMode('schedule');
                              if (!scheduleDateTime) {
                                setScheduleDateTime(toLocalDateTimeInputValue(new Date(Date.now() + 3600_000)));
                              }
                            }}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                              createMode === 'schedule'
                                ? 'bg-[#226144] text-white shadow-xs'
                                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>Schedule</span>
                          </button>
                        </div>

                        <input
                          type="text"
                          placeholder="Meeting title (e.g. Daily Standup, Sprint Review)"
                          value={meet.createTitleInput}
                          onChange={(e) => meet.setCreateTitleInput(e.target.value)}
                          className="w-full bg-[#FCFAF6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                        />

                        {createMode === 'schedule' && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div className="sm:col-span-2">
                              <label
                                htmlFor="htMeetScheduleTime"
                                className="block text-[10px] font-bold uppercase tracking-wider text-[#5C554E] dark:text-[#9CA89F] mb-1"
                              >
                                Date &amp; Time
                              </label>
                              <input
                                id="htMeetScheduleTime"
                                type="datetime-local"
                                value={scheduleDateTime}
                                onChange={(e) => setScheduleDateTime(e.target.value)}
                                className="w-full bg-[#FCFAF6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                                required
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="htMeetDuration"
                                className="block text-[10px] font-bold uppercase tracking-wider text-[#5C554E] dark:text-[#9CA89F] mb-1"
                              >
                                Duration
                              </label>
                              <select
                                id="htMeetDuration"
                                value={scheduleDuration}
                                onChange={(e) => setScheduleDuration(Number(e.target.value))}
                                className="w-full bg-[#FCFAF6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                              >
                                <option value={15}>15 mins</option>
                                <option value={30}>30 mins</option>
                                <option value={45}>45 mins</option>
                                <option value={60}>1 hour</option>
                                <option value={90}>1.5 hours</option>
                                <option value={120}>2 hours</option>
                              </select>
                            </div>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={meet.busyAction || (createMode === 'instant' && !meet.hasMediaPermissions)}
                          title={
                            createMode === 'instant' && !meet.hasMediaPermissions
                              ? 'Allow both Microphone and Camera permissions first'
                              : undefined
                          }
                          className="w-full px-4 py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                        >
                          {createMode === 'instant' && <Plus className="w-4 h-4" />}
                          {createMode === 'link' && <Link2 className="w-4 h-4" />}
                          {createMode === 'schedule' && <Calendar className="w-4 h-4" />}
                          <span>
                            {meet.busyAction
                              ? 'Working...'
                              : createMode === 'instant'
                              ? 'Start Instant HT Meet'
                              : createMode === 'link'
                              ? 'Generate Meeting Link'
                              : 'Schedule Future HT Meet'}
                          </span>
                        </button>
                      </form>

                      {meet.createdInvite && (
                        <div className="p-3.5 rounded-2xl bg-[#EAF3ED] dark:bg-[#192E22] border border-[#CFE4D7] dark:border-[#2C523D] space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#1E4F38] dark:text-emerald-200 truncate">
                                {meet.createdInvite.room.title}
                              </div>
                              <div className="text-[11px] text-[#226144] dark:text-emerald-300 flex items-center gap-1.5 mt-0.5">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {meet.createdInvite.room.scheduledFor
                                    ? `${formatScheduledDateTime(meet.createdInvite.room.scheduledFor)}${
                                        meet.createdInvite.room.durationMinutes
                                          ? ` (${meet.createdInvite.room.durationMinutes}m)`
                                          : ''
                                      }`
                                    : 'Shareable link ready — Host can start anytime'}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => meet.setCreatedInvite(null)}
                              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                              aria-label="Dismiss generated link"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              value={meet.createdInvite.link}
                              className="flex-1 min-w-0 bg-white/80 dark:bg-[#111613] border border-[#CFE4D7] dark:border-[#2C523D] rounded-xl px-2.5 py-1.5 text-[11px] font-mono text-[#2D2A26] dark:text-[#EAE6DF]"
                            />
                            <button
                              type="button"
                              onClick={() => copyInviteByCode(meet.createdInvite!.room.meetingCode)}
                              className="px-3 py-1.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              {copiedInviteKey === meet.createdInvite.room.meetingCode ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy Link</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => meet.joinExistingMeeting(meet.createdInvite!.room.meetingCode)}
                              disabled={meet.busyAction || !meet.hasMediaPermissions}
                              className="px-3 py-1.5 rounded-lg bg-[#36493B] hover:bg-[#2A3A2F] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              Start &amp; Join Now
                            </button>
                            <button
                              type="button"
                              onClick={() => meet.closeMeetingPermanently(meet.createdInvite!.room.meetingCode)}
                              className="px-3 py-1.5 rounded-lg bg-rose-600/15 hover:bg-rose-600/25 text-rose-700 dark:text-rose-300 text-[11px] font-bold cursor-pointer"
                            >
                              Close Permanently
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] flex items-start gap-3 text-xs text-[#5C554E] dark:text-[#9CA89F]">
                      <Shield className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="space-y-1.5">
                        <div className="font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                          Restricted Chat — Admin &amp; TL Only
                        </div>
                        <p>
                          In private chats and Chat with Admin, only Admin and Team Leads can create meetings. Anyone can create a meeting in a public chat.
                        </p>
                        {publicChannels.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedGroupId(publicChannels[0].id)}
                            className="text-[11px] font-bold text-[#226144] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Switch to #{publicChannels[0].name} (Public Chat) →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Join by Code + Active & Scheduled Meetings Directory */}
              <div className="lg:col-span-5 space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    meet.joinExistingMeeting(extractMeetCode(meet.joinCodeInput));
                  }}
                  className="p-4 rounded-2xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-2.5"
                >
                  <label htmlFor="htMeetCodeInput" className="block text-xs font-bold">
                    Join with a Meeting Code or Link
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="htMeetCodeInput"
                      type="text"
                      placeholder="ht-abc-defg or invite URL"
                      value={meet.joinCodeInput}
                      onChange={(e) => meet.setJoinCodeInput(e.target.value)}
                      className="flex-1 min-w-0 bg-[#FCFAF6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#226144]"
                    />
                    <button
                      type="submit"
                      disabled={meet.busyAction || !meet.joinCodeInput.trim() || !meet.hasMediaPermissions}
                      title={!meet.hasMediaPermissions ? 'Allow both Microphone and Camera permissions first' : undefined}
                      className="px-4 py-2 rounded-xl bg-[#36493B] hover:bg-[#2A3A2F] text-white text-xs font-bold disabled:opacity-45 cursor-pointer shrink-0"
                    >
                      Join
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl border border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E8] dark:bg-[#1E2521] overflow-hidden flex flex-col max-h-[340px]">
                  <div className="px-4 py-3 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between text-xs font-bold gap-2">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Users className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                      <span className="truncate">Organization Meetings</span>
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300">
                        {meet.liveMeetings.filter((m) => m.status === 'LIVE').length} Live
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200">
                        {meet.liveMeetings.filter((m) => m.status === 'SCHEDULED').length} Scheduled
                      </span>
                    </div>
                  </div>

                  <div className="overflow-y-auto divide-y divide-[#E6DFD3] dark:divide-[#2B332E] p-2 space-y-1.5">
                    {meet.liveMeetings.length === 0 ? (
                      <div className="py-8 px-3 text-center text-xs text-[#8C8375]">
                        No active or scheduled HT Meet rooms right now.
                      </div>
                    ) : (
                      meet.liveMeetings.map((m) => {
                        const isScheduled = m.status === 'SCHEDULED';
                        const canManageThisRoom = isAdmin || m.hostId === currentUser.id;
                        return (
                          <div
                            key={m.id}
                            className="p-2.5 rounded-xl bg-[#FCFAF6] dark:bg-[#161B18] border border-[#E6DFD3] dark:border-[#2B332E] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-bold flex items-center gap-1.5 flex-wrap">
                                  <span className="truncate">{m.title}</span>
                                  {m.locked && (
                                    <Lock className="w-3 h-3 text-amber-600 shrink-0" aria-label="Locked" />
                                  )}
                                  {isScheduled ? (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                      <Calendar className="w-2.5 h-2.5" />
                                      Scheduled
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      Live
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] font-mono truncate mt-0.5">
                                  {m.meetingCode} • Host: {m.hostName}
                                  {!isScheduled ? ` • ${m.activeParticipantCount} in call` : ''}
                                </div>
                                {isScheduled && (
                                  <div className="text-[10px] text-amber-700 dark:text-amber-300 flex items-center gap-1 mt-0.5">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {formatScheduledDateTime(m.scheduledFor)}
                                      {m.durationMinutes ? ` • ${m.durationMinutes}m` : ''}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => copyInviteByCode(m.meetingCode)}
                                className="px-2 py-1 rounded-lg border border-[#DFD6C7] dark:border-[#2E3732] hover:bg-[#EFE8DA] dark:hover:bg-[#222B25] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                title="Copy meeting link"
                              >
                                {copiedInviteKey === m.meetingCode ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Link</span>
                                  </>
                                )}
                              </button>

                              {canManageThisRoom && (
                                <button
                                  type="button"
                                  onClick={() => meet.closeMeetingPermanently(m.meetingCode)}
                                  disabled={meet.busyAction}
                                  className="px-2 py-1 rounded-lg bg-rose-600/10 hover:bg-rose-600/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  title="Permanently close meeting"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Close Permanently</span>
                                </button>
                              )}

                              {!isScheduled || canManageThisRoom ? (
                                <button
                                  type="button"
                                  onClick={() => meet.joinExistingMeeting(m.meetingCode)}
                                  disabled={meet.busyAction || !meet.hasMediaPermissions}
                                  title={!meet.hasMediaPermissions ? 'Allow both Microphone and Camera permissions first' : undefined}
                                  className="px-3 py-1 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {isScheduled ? 'Start & Join' : 'Join Now'}
                                </button>
                              ) : (
                                <span className="px-2.5 py-1 rounded-lg bg-[#EFE8DA] dark:bg-[#222B25] text-[#736B5E] dark:text-[#9CA89F] text-[10px] font-semibold">
                                  Waiting for Host
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Stage 2: Active Live HT Meet Studio (Google Meet Layout)
  const spotlightParticipant =
    sortedParticipants.find((p) => p.userId === pinnedUserId) ||
    sortedParticipants.find((p) => p.screenSharing) ||
    null;
  const gridParticipants = spotlightParticipant
    ? sortedParticipants.filter((p) => p.userId !== spotlightParticipant.userId)
    : sortedParticipants;

  const getParticipantStream = (userId: string): MediaStream | null => {
    if (userId === currentUser.id) {
      return meet.screenSharing && meet.screenStream ? meet.screenStream : meet.localStream;
    }
    return meet.remoteStreams[userId] || null;
  };

  const count = sortedParticipants.length;
  const gridColsClass =
    count <= 1
      ? 'grid-cols-1 max-w-4xl mx-auto w-full'
      : count === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : count <= 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="fixed inset-0 z-50 bg-[#0F1512] text-white flex flex-col h-[100dvh] w-full overflow-hidden">
      {/* Persistent audio elements so remote voices play cleanly regardless of video layout or camera state */}
      {Object.entries(meet.remoteStreams).map(([peerId, stream]) => (
        <RemoteAudioPlayer key={peerId} stream={stream} />
      ))}

      {/* Top Studio Header Bar */}
      <div className="px-3 sm:px-5 py-2.5 border-b border-white/10 bg-[#141C18] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#226144] text-white text-xs font-extrabold shrink-0">
            <Video className="w-3.5 h-3.5" />
            <span>HT Meet</span>
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold truncate max-w-[140px] sm:max-w-xs flex items-center gap-1.5">
              <span className="truncate">{meet.room.title}</span>
              {meet.room.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
            </div>
            <div className="text-[10px] font-mono text-emerald-300/90 flex items-center gap-2">
              <span>{formatMeetTimer(meet.durationSeconds)}</span>
              <span className="hidden sm:inline">• {meet.room.meetingCode}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={copyMeetInvite}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
            title="Copy HT Meet invite link"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline text-emerald-200">Copied Link</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline font-mono">{meet.room.meetingCode}</span>
                <span className="sm:hidden">Invite</span>
              </>
            )}
          </button>

          {isHostOrAdmin && (
            <button
              type="button"
              onClick={async () => {
                await meet.endMeetingForAll();
                closeHtMeet();
              }}
              disabled={meet.busyAction}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-600/85 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              title="Permanently close meeting for everyone"
            >
              <Power className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Close Meet</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            title="Minimize to floating bar"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Notices */}
      {(meet.banner || meet.mediaNotice) && (
        <div className="px-3 sm:px-5 pt-2 shrink-0 space-y-1.5">
          {meet.banner && (
            <div className="px-3 py-2 rounded-xl bg-[#1E2B24] border border-emerald-500/30 text-xs flex items-center justify-between">
              <span>{meet.banner.message}</span>
              <button type="button" onClick={() => meet.setBanner(null)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {meet.mediaNotice && (
            <div className="px-3 py-1.5 rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-200 text-[11px]">
              {meet.mediaNotice}
            </div>
          )}
        </div>
      )}

      {/* Center Stage: Tiles + Optional Side Panel */}
      <div className="flex-1 min-h-0 flex gap-3 p-2.5 sm:p-4 overflow-hidden relative">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto">
          {spotlightParticipant ? (
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 sm:gap-3 h-full">
              <div className="flex-1 min-h-[240px]">
                <VideoTile
                  participant={spotlightParticipant}
                  stream={getParticipantStream(spotlightParticipant.userId)}
                  isSelf={spotlightParticipant.userId === currentUser.id}
                  isPinned={pinnedUserId === spotlightParticipant.userId}
                  onTogglePin={(uid) =>
                    setPinnedUserId((prev) => (prev === uid ? null : uid))
                  }
                />
              </div>
              {gridParticipants.length > 0 && (
                <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto lg:w-64 shrink-0 pb-1 lg:pb-0">
                  {gridParticipants.map((p) => (
                    <div key={p.userId} className="w-44 lg:w-full h-28 lg:h-36 shrink-0">
                      <VideoTile
                        participant={p}
                        stream={getParticipantStream(p.userId)}
                        isSelf={p.userId === currentUser.id}
                        isPinned={false}
                        compact
                        onTogglePin={(uid) => setPinnedUserId(uid)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className={`grid ${gridColsClass} gap-2.5 sm:gap-3 flex-1 auto-rows-fr`}>
              {sortedParticipants.map((p) => (
                <VideoTile
                  key={p.userId}
                  participant={p}
                  stream={getParticipantStream(p.userId)}
                  isSelf={p.userId === currentUser.id}
                  isPinned={false}
                  onTogglePin={(uid) => setPinnedUserId(uid)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Side Drawer: People & Chat (Overlay Sheet on Mobile, Docked Card on Desktop) */}
        {sidePanel !== 'none' && (
          <aside className="fixed inset-0 z-50 md:static md:z-auto md:w-80 bg-[#17201B] md:border md:border-white/10 md:rounded-2xl flex flex-col h-full shrink-0 overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#1D2822]">
              <div className="grid grid-cols-2 gap-1 bg-black/25 p-1 rounded-xl flex-1">
                <button
                  type="button"
                  onClick={() => setSidePanel('people')}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    sidePanel === 'people'
                      ? 'bg-[#226144] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  People ({sortedParticipants.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSidePanel('chat')}
                  className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    sidePanel === 'chat'
                      ? 'bg-[#226144] text-white'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  Chat
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSidePanel('none')}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
                aria-label="Close panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sidePanel === 'people' ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {isHostOrAdmin && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={meet.muteAll}
                      className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold cursor-pointer"
                    >
                      <VolumeX className="w-3.5 h-3.5 text-amber-300" />
                      <span>Mute All</span>
                    </button>
                    <button
                      type="button"
                      onClick={meet.toggleLock}
                      className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-bold cursor-pointer"
                    >
                      {meet.room.locked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Unlock</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-300" />
                          <span>Lock Room</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  {sortedParticipants.map((p) => (
                    <div
                      key={p.userId}
                      className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={
                            p.avatar ||
                            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                          }
                          alt={p.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold truncate">
                            {p.name}
                            {p.userId === currentUser.id ? ' (You)' : ''}
                          </div>
                          <div className="text-[10px] text-white/60 truncate">
                            {p.host ? 'Host • ' : ''}
                            {p.employeeId ? `${p.employeeId} • ` : ''}
                            {p.role.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.handRaised && <Hand className="w-3.5 h-3.5 text-amber-400" />}
                        {p.micMuted ? (
                          <MicOff className="w-3.5 h-3.5 text-rose-400" />
                        ) : (
                          <Mic className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                        {isHostOrAdmin && p.userId !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => meet.kickParticipant(p.userId)}
                            className="p-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 cursor-pointer"
                            title={`Remove ${p.name}`}
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                  {meet.room.messages.length === 0 ? (
                    <div className="text-center py-8 text-xs text-white/50">
                      Messages sent here are visible to everyone in this HT Meet session.
                    </div>
                  ) : (
                    meet.room.messages.map((m) => (
                      <div key={m.id} className="space-y-0.5 text-xs">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold text-emerald-300">{m.senderName}</span>
                          <span className="text-white/45 font-mono">
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div className="p-2 rounded-xl bg-white/8 text-white/95 break-words">
                          {m.content}
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatBottomRef} />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatDraft.trim()) return;
                    const msg = chatDraft;
                    setChatDraft('');
                    meet.sendMeetingChat(msg);
                  }}
                  className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#1D2822]"
                >
                  <input
                    type="text"
                    placeholder="Send message to call..."
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    className="flex-1 min-w-0 bg-black/30 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder-white/45 focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    disabled={!chatDraft.trim()}
                    className="p-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] disabled:opacity-40 text-white cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Google Meet Style Bottom Control Dock (Mobile Touch Friendly) */}
      <div className="px-2 sm:px-6 py-2.5 sm:py-3.5 border-t border-white/10 bg-[#141C18] flex flex-wrap items-center justify-center gap-2 sm:gap-3 shrink-0 relative">
        <button
          type="button"
          onClick={meet.toggleMic}
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            meet.micMuted
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-[#26332C] hover:bg-[#314239] text-white'
          }`}
          title={meet.micMuted ? 'Turn microphone on' : 'Mute microphone'}
        >
          {meet.micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={meet.toggleCam}
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            meet.cameraOff
              ? 'bg-rose-600 hover:bg-rose-700 text-white'
              : 'bg-[#26332C] hover:bg-[#314239] text-white'
          }`}
          title={meet.cameraOff ? 'Turn camera on' : 'Turn camera off'}
        >
          {meet.cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>

        {canScreenShare && (
          <button
            type="button"
            onClick={meet.toggleScreenShare}
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              meet.screenSharing
                ? 'bg-emerald-500 text-stone-950'
                : 'bg-[#26332C] hover:bg-[#314239] text-white'
            }`}
            title={meet.screenSharing ? 'Stop presenting screen' : 'Present screen'}
          >
            <MonitorUp className="w-5 h-5" />
          </button>
        )}

        <button
          type="button"
          onClick={meet.toggleHandRaise}
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            meet.handRaised
              ? 'bg-amber-400 text-stone-950'
              : 'bg-[#26332C] hover:bg-[#314239] text-white'
          }`}
          title={meet.handRaised ? 'Lower hand' : 'Raise hand'}
        >
          <Hand className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setSidePanel((prev) => (prev === 'people' ? 'none' : 'people'))}
          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            sidePanel === 'people'
              ? 'bg-[#226144] text-white'
              : 'bg-[#26332C] hover:bg-[#314239] text-white'
          }`}
          title="Participants"
        >
          <Users className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white text-[#141C18] text-[10px] font-extrabold flex items-center justify-center">
            {sortedParticipants.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSidePanel((prev) => (prev === 'chat' ? 'none' : 'chat'))}
          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            sidePanel === 'chat'
              ? 'bg-[#226144] text-white'
              : 'bg-[#26332C] hover:bg-[#314239] text-white'
          }`}
          title="In-call messages"
        >
          <MessageSquare className="w-5 h-5" />
          {unreadChatCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadChatCount}
            </span>
          )}
        </button>

        {isHostOrAdmin && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setHostMenuOpen((v) => !v)}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                hostMenuOpen
                  ? 'bg-[#226144] text-white'
                  : 'bg-[#26332C] hover:bg-[#314239] text-white'
              }`}
              title="Host controls"
            >
              <Shield className="w-5 h-5 hidden sm:block" />
              <MoreHorizontal className="w-5 h-5 sm:hidden" />
            </button>

            {hostMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setHostMenuOpen(false)}
                />
                <div className="absolute bottom-full right-0 mb-3 w-52 rounded-2xl bg-[#1D2822] border border-white/15 shadow-2xl p-1.5 space-y-1 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setHostMenuOpen(false);
                      meet.muteAll();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/10 text-left cursor-pointer"
                  >
                    <VolumeX className="w-4 h-4 text-amber-300" />
                    <span>Mute all microphones</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHostMenuOpen(false);
                      meet.toggleLock();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-white/10 text-left cursor-pointer"
                  >
                    {meet.room.locked ? (
                      <>
                        <Unlock className="w-4 h-4 text-emerald-300" />
                        <span>Unlock meeting</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 text-amber-300" />
                        <span>Lock meeting</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setHostMenuOpen(false);
                      await meet.endMeetingForAll();
                      closeHtMeet();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-600/25 text-rose-300 font-bold text-left cursor-pointer"
                  >
                    <Power className="w-4 h-4" />
                    <span>Permanently close meeting</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleLeaveButtonClick}
          className="h-11 sm:h-12 px-4 sm:px-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
          title="Leave or close HT Meet"
        >
          <PhoneOff className="w-4 h-4" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>

      {leaveConfirmOpen && isHostOrAdmin && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Leave or permanently close HT Meet"
            className="w-full max-w-sm rounded-2xl bg-[#19221D] border border-white/15 p-5 shadow-2xl space-y-4 text-white"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold">
                {isActualHost ? 'Leave & Close HT Meet?' : 'Leave or Close HT Meet?'}
              </h3>
              <p className="text-xs text-white/70">
                {isActualHost
                  ? 'You created this meeting and are the host. Leaving will permanently close the meeting for all participants.'
                  : 'Other participants are still in this session. Permanently close the meeting for everyone, or leave so the host and members can continue.'}
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={async () => {
                  setLeaveConfirmOpen(false);
                  await meet.leaveCurrentMeeting(true);
                  closeHtMeet();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Power className="w-4 h-4" />
                <span>{isActualHost ? 'Leave & Close Meeting for All' : 'Permanently Close for Everyone'}</span>
              </button>
              {!isActualHost && (
                <button
                  type="button"
                  onClick={async () => {
                    setLeaveConfirmOpen(false);
                    await meet.leaveCurrentMeeting(false);
                    closeHtMeet();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  Leave Meeting Only
                </button>
              )}
              <button
                type="button"
                onClick={() => setLeaveConfirmOpen(false)}
                className="w-full py-2 px-4 rounded-xl text-white/70 hover:text-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
