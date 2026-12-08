import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  Hash,
  Lock,
  UserPlus,
  Send,
  Paperclip,
  Smile,
  Code,
  Bold,
  Info,
  Pin,
  Headphones,
  Image as ImageIcon,
  AlertCircle,
  FileCheck,
  FileArchive,
  Film,
  X,
  Sparkles,
  UploadCloud,
  Palette,
  PhoneCall,
  Video,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { MessageItem } from './MessageItem';
import type { MessageAttachment } from '../../types';

const EMOJI_CATEGORIES = [
  {
    name: 'Quick Reactions',
    emojis: ['👍', '❤️', '🚀', '🔥', '👀', '🎉', '👏', '🤝', '💯', '✨', '⚡', '✅'],
  },
  {
    name: 'Smileys & Expressions',
    emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🥹', '😇', '😉', '😊', '😋', '😎', '😍', '🥰', '😘', '🥳', '🤔', '🫡'],
  },
  {
    name: 'Gestures & People',
    emojis: ['👋', '👌', '🤌', '✌️', '🤞', '👊', '✊', '🤛', '🤜', '🤘', '🤟', '🤙', '👈', '👉', '👆', '👇', '✋', '🤚', '💪', '🙏'],
  },
  {
    name: 'Tech, Office & Work',
    emojis: ['💻', '🖥️', '⌨️', '🖱️', '📱', '💾', '📁', '📂', '📄', '📊', '📈', '📌', '🔒', '🛡️', '⚙️', '💡', '⏰', '📅', '🏆', '🎯'],
  },
];

export const ChatArea: React.FC = () => {
  const {
    activeGroup,
    messages,
    users,
    currentUser,
    sendMessage,
    uploadAttachmentFile,
    markGroupMessagesAsRead,
    searchQuery,
    canAccessGroup,
    canManageGroupMembers,
    setIsManageMembersOpen,
    isMemberInspectorOpen,
    setIsMemberInspectorOpen,
    setIsSidebarOpen,
    isChatFullScreen,
    setIsChatFullScreen,
    toggleChatFullScreen,
    requestGroupAccess,
    requests,
    isAdmin,
    isGroupCreatedByTL,
    openUserProfile,
    startCall,
    openHtMeet,
    chatBackground,
    setIsChatBackgroundOpen,
    theme,
  } = useChat();

  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadingProgress, setUploadingProgress] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeGroup?.id]);

  // Allow Escape key to return from Full Screen chat to Normal Screen when no modal dialog is open
  useEffect(() => {
    if (!isChatFullScreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) {
        setIsChatFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isChatFullScreen, setIsChatFullScreen]);

  // Mark messages in the currently active group as viewed (WhatsApp-style read receipt)
  useEffect(() => {
    if (!activeGroup) return;
    const hasAccessToActive = canAccessGroup(activeGroup.id);
    if (!hasAccessToActive && !isAdmin) return;

    const unreadExists = messages.some(
      (m) =>
        m.groupId === activeGroup.id &&
        !m.isSystem &&
        !m.id.startsWith('temp-') &&
        m.senderId !== currentUser.id &&
        !(m.readBy || []).includes(currentUser.id)
    );
    if (unreadExists) {
      markGroupMessagesAsRead(activeGroup.id);
    }
  }, [activeGroup, messages, currentUser.id, canAccessGroup, isAdmin, markGroupMessagesAsRead]);

  if (!activeGroup) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#FAF7F2] dark:bg-[#111613] text-[#8C8375] dark:text-[#9CA89F] text-sm p-6 space-y-3 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] shadow-xs flex items-center justify-center p-2 ring-1 ring-[#226144]/20 overflow-hidden">
          <img src="/company-logo.jpg" alt="Company Logo" className="w-full h-full object-contain" />
        </div>
        <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] font-medium">
          Select a channel or direct message to begin chatting.
        </p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {!isChatFullScreen && (
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              Browse Channels &amp; Chats
            </button>
          )}
          {isChatFullScreen && (
            <button
              type="button"
              onClick={() => setIsChatFullScreen(false)}
              className="px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Normal Screen</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const hasAccess = canAccessGroup(activeGroup.id);
  const canManage = canManageGroupMembers(activeGroup.id);
  const isPendingAccount = currentUser.status === 'pending';
  const isSuspendedAccount = currentUser.status === 'suspended';

  const hasPendingRequest = requests.some(
    (r) => r.userId === currentUser.id && r.groupId === activeGroup.id && r.status === 'pending'
  );

  const groupMembers = users.filter((u) => activeGroup.memberIds.includes(u.id));

  const channelMessages = messages.filter((m) => {
    if (m.groupId !== activeGroup.id) return false;
    if (!searchQuery.trim()) return true;
    return m.content.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const pinnedMessages = channelMessages.filter((m) => m.isPinned);

  // Determine active chat surface appearance
  const isPhotoBg = chatBackground.mode === 'photo' && Boolean(chatBackground.value);
  const isCustomColorBg = chatBackground.mode === 'color' && Boolean(chatBackground.value);
  const isDarkChatSurface = isPhotoBg
    ? true
    : isCustomColorBg
    ? Boolean(chatBackground.isDark)
    : theme === 'dark';

  const streamInlineStyle: React.CSSProperties = isPhotoBg
    ? {
        backgroundImage: `url("${chatBackground.value}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : isCustomColorBg
    ? { backgroundColor: chatBackground.value }
    : {};

  // Display label for direct messages
  const dmPartner =
    activeGroup.type === 'direct'
      ? users.find(
          (u) =>
            u.id ===
            (activeGroup.directUserIds?.find((id) => id !== currentUser.id) ||
              activeGroup.memberIds.find((id) => id !== currentUser.id))
        )
      : null;

  const displayChannelName = dmPartner ? dmPartner.name : activeGroup.name;

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && attachments.length === 0) return;
    if (isPendingAccount || isSuspendedAccount || (!hasAccess && !isAdmin)) return;

    const textToSend = inputText;
    const attachmentsToSend = [...attachments];
    setInputText('');
    setAttachments([]);
    setShowEmojiPicker(false);
    setShowMentionSuggestions(false);
    setFileError(null);

    await sendMessage(activeGroup.id, textToSend, attachmentsToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError(null);

    const MAX_SIZE_BYTES = 1024 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      const sizeInGb = (file.size / (1024 * 1024 * 1024)).toFixed(2);
      setFileError(`⚠️ File exceeds the 1GB limit (${sizeInGb} GB). Please select a file up to 1GB.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploadingProgress(35);
    const res = await uploadAttachmentFile(file);
    setUploadingProgress(100);
    setTimeout(() => setUploadingProgress(null), 200);

    if (res.success && res.attachment) {
      setAttachments((prev) => [...prev, res.attachment!]);
    } else {
      setFileError(res.error || 'Failed to upload file.');
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleInsertMention = (userName: string) => {
    setInputText((prev) => `${prev}@${userName} `);
    setShowMentionSuggestions(false);
    textareaRef.current?.focus();
  };

  const handleInsertFormatting = (prefix: string, suffix: string) => {
    setInputText((prev) => `${prev}${prefix}text${suffix}`);
    textareaRef.current?.focus();
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] overflow-hidden">
      {/* Hidden File Input for Real 1GB File Upload */}
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

      {/* Channel Header Bar */}
      <div className="min-h-14 py-1.5 border-b border-[#E6DFD3] dark:border-[#2B332E] px-2.5 sm:px-4 flex items-center justify-between gap-2 shrink-0 bg-[#FCFAF6] dark:bg-[#161B18]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-bold text-[#2D2A26] dark:text-[#EAE6DF] text-xs sm:text-sm min-w-0 max-w-full">
            {activeGroup.type === 'private' || activeGroup.type === 'direct' ? (
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] sm:text-xs shrink-0">
                <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                <span className="hidden xs:inline sm:inline">
                  {activeGroup.type === 'direct' ? 'DIRECT' : 'PRIVATE'}
                </span>
              </span>
            ) : activeGroup.isAdminHelpdesk ? (
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-[10px] sm:text-xs shrink-0">
                <Headphones className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span className="hidden sm:inline">ADMIN TERMINAL</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded bg-emerald-50 dark:bg-[#1F3A2B] text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-[#2C523D] text-[10px] sm:text-xs shrink-0">
                <Hash className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                <span className="hidden sm:inline">PUBLIC</span>
              </span>
            )}
            {activeGroup.type === 'direct' && dmPartner ? (
              <button
                type="button"
                onClick={() => openUserProfile(dmPartner)}
                className="truncate max-w-[140px] sm:max-w-[200px] hover:underline cursor-pointer text-left"
                title="View user profile"
              >
                {displayChannelName}
              </button>
            ) : (
              <span className="truncate max-w-[140px] sm:max-w-[200px]">#{displayChannelName}</span>
            )}
            {isGroupCreatedByTL(activeGroup) && (
              <span className="hidden sm:inline text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shrink-0 whitespace-nowrap">
                created by TL
              </span>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#736B5E] dark:text-[#9CA89F] min-w-0 flex-1">
            <span className="shrink-0">•</span>
            <span className="truncate">
              {activeGroup.topic || activeGroup.description || 'Internal Channel'}
            </span>
          </div>
        </div>

        {/* Right Channel Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Direct Call Actions for 1-on-1 Direct Message */}
          {activeGroup.type === 'direct' && dmPartner && dmPartner.status === 'active' && (
            <>
              <button
                type="button"
                onClick={() => startCall(dmPartner, 'audio')}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-bold bg-[#226144] hover:bg-[#1B4D36] text-white transition-colors cursor-pointer shadow-2xs"
                title={`Voice call ${dmPartner.name}`}
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Call</span>
              </button>
              <button
                type="button"
                onClick={() => startCall(dmPartner, 'video')}
                className="p-1.5 rounded-lg border border-[#CFE4D7] dark:border-[#2C523D] bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 transition-colors cursor-pointer"
                title={`Video call ${dmPartner.name}`}
              >
                <Video className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {/* Channel HT Meet Launch Button */}
          <button
            type="button"
            onClick={() =>
              openHtMeet({
                title: `#${displayChannelName} HT Meet`,
                groupId: activeGroup.id,
              })
            }
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-bold bg-[#226144] hover:bg-[#1B4D36] text-white transition-colors cursor-pointer shadow-2xs"
            title={
              isAdmin || (activeGroup.type === 'public' && !activeGroup.isAdminHelpdesk)
                ? `Create, schedule, or join HT Meet for #${displayChannelName}`
                : 'Join an active HT Meet'
            }
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden md:inline">HT Meet</span>
          </button>

          {/* Chat Background / Wallpaper Customization Button */}
          <button
            type="button"
            onClick={() => setIsChatBackgroundOpen(true)}
            className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-bold border border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E9] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] text-[#5C554E] dark:text-[#C8C3BA] hover:text-[#226144] dark:hover:text-emerald-400 transition-colors cursor-pointer"
            title="Customize Chat Background Color or Photo"
          >
            <Palette className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
            <span className="hidden md:inline">Background</span>
          </button>

          {/* Member Stack Counter */}
          <div
            onClick={() => setIsMemberInspectorOpen(!isMemberInspectorOpen)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E9] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] cursor-pointer transition-colors"
            title="View permitted group members"
          >
            <div className="flex -space-x-1.5 overflow-hidden">
              {groupMembers.slice(0, 3).map((m) => (
                <img
                  key={m.id}
                  src={m.avatar}
                  alt={m.name}
                  className="inline-block h-5 w-5 rounded-full ring-2 ring-white dark:ring-[#161B18] object-cover"
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-[#2D2A26] dark:text-[#EAE6DF]">
              {groupMembers.length}
            </span>
          </div>

          {/* Manage Members */}
          {canManage && (
            <button
              onClick={() => setIsManageMembersOpen(true, activeGroup)}
              className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] transition-colors cursor-pointer"
              title="Add or remove group members"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Manage Access</span>
            </button>
          )}

          {/* Member Inspector Toggle */}
          <button
            onClick={() => setIsMemberInspectorOpen(!isMemberInspectorOpen)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              isMemberInspectorOpen
                ? 'bg-[#EAE2D3] dark:bg-[#222B25] border-[#DFD6C7] dark:border-[#2E3732] text-[#226144] dark:text-emerald-400'
                : 'border-[#E6DFD3] dark:border-[#2B332E] text-[#736B5E] dark:text-[#9CA89F] hover:text-[#226144] hover:bg-[#F7F2E9] dark:hover:bg-[#1E2521]'
            }`}
            title="Toggle Details & Members Inspector"
          >
            <Info className="w-4 h-4" />
          </button>

          {/* Full Screen / Normal Screen Chat Toggle */}
          <button
            type="button"
            onClick={toggleChatFullScreen}
            aria-pressed={isChatFullScreen}
            aria-label={isChatFullScreen ? 'Switch to Normal Screen' : 'Switch to Full Screen'}
            title={isChatFullScreen ? 'Normal Screen (Esc)' : 'View Chat in Full Screen'}
            className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              isChatFullScreen
                ? 'bg-[#226144] hover:bg-[#1B4D36] text-white border-[#226144] shadow-2xs'
                : 'border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E9] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] text-[#5C554E] dark:text-[#C8C3BA] hover:text-[#226144] dark:hover:text-emerald-400'
            }`}
          >
            {isChatFullScreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Normal</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Full Screen</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pinned Messages Bar */}
      {pinnedMessages.length > 0 && (
        <div className="bg-[#FAF3E6] dark:bg-[#231F16] border-b border-[#EADFC9] dark:border-[#3A3222] px-4 py-1.5 flex items-center justify-between text-xs text-[#5C4825] dark:text-amber-200">
          <div className="flex items-center gap-2 truncate">
            <Pin className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
            <span className="font-bold">Pinned:</span>
            <span className="truncate">{pinnedMessages[0].content}</span>
          </div>
          <span className="text-[10px] text-[#735A2E] dark:text-amber-300/80 font-semibold shrink-0">
            {pinnedMessages.length} pinned item(s)
          </span>
        </div>
      )}

      {/* Message List Stream with Custom Background Support */}
      <div
        className={`relative flex-1 overflow-y-auto px-2.5 sm:px-4 py-3 space-y-3 transition-colors ${
          !isPhotoBg && !isCustomColorBg ? 'bg-[#FAF7F2] dark:bg-[#111613]' : ''
        }`}
        style={streamInlineStyle}
      >
        {/* Photo Dim Overlay for legibility */}
        {isPhotoBg && (
          <div
            className="fixed inset-0 pointer-events-none"
            style={{
              position: 'sticky',
              top: 0,
              height: 0,
              zIndex: 0,
            }}
          />
        )}
        {isPhotoBg && (
          <div
            className="pointer-events-none absolute inset-0 bg-black"
            style={{ opacity: chatBackground.overlayOpacity ?? 0.35 }}
          />
        )}

        <div className="relative z-10 space-y-3">
          {channelMessages.length === 0 ? (
            <div
              className={`py-16 text-center text-xs space-y-2 ${
                isDarkChatSurface ? 'text-stone-300' : 'text-[#8C8375]'
              }`}
            >
              <div
                className={`inline-block px-5 py-4 rounded-2xl border backdrop-blur-xs ${
                  isDarkChatSurface
                    ? 'bg-black/40 border-white/10 text-stone-200'
                    : 'bg-white/70 border-[#E6DFD3] text-[#544F45]'
                }`}
              >
                <p className="font-bold">Start of #{displayChannelName}</p>
                <p className="max-w-xs mx-auto mt-1 opacity-85">
                  This is the beginning of #{displayChannelName}. Share messages, files up to 1GB, or emoji reactions!
                </p>
              </div>
            </div>
          ) : (
            channelMessages.map((msg) => {
              const sender = users.find((u) => u.id === msg.senderId);
              return (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  sender={sender}
                  isCurrentUser={msg.senderId === currentUser.id}
                  isDarkSurface={isDarkChatSurface}
                />
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Private Group Access Gate Notice */}
      {!hasAccess && !isAdmin ? (
        <div className="p-4 bg-[#FCFAF6] dark:bg-[#161B18] border-t border-[#E6DFD3] dark:border-[#2B332E] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              This is a restricted <strong>Private Group</strong>. Members must be explicitly permitted by Admin to participate.
            </span>
          </div>

          {hasPendingRequest ? (
            <span className="px-3 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 font-bold text-xs border border-amber-300 dark:border-amber-800">
              Access Request Pending Admin Approval
            </span>
          ) : (
            <button
              onClick={() => requestGroupAccess(activeGroup.id)}
              className="px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer"
            >
              Request Access from Admin
            </button>
          )}
        </div>
      ) : (
        /* Active Chat Input Area */
        <div className="p-2.5 sm:p-3 bg-[#FCFAF6] dark:bg-[#161B18] border-t border-[#E6DFD3] dark:border-[#2B332E]">
          {/* File Error Notification */}
          {fileError && (
            <div className="mb-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>{fileError}</span>
              </div>
              <button
                onClick={() => setFileError(null)}
                className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Uploading progress bar */}
          {uploadingProgress !== null && (
            <div className="mb-2 p-2 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] text-xs text-[#226144] dark:text-emerald-300 space-y-1">
              <div className="flex justify-between text-[11px] font-bold">
                <span className="flex items-center gap-1.5">
                  <UploadCloud className="w-3.5 h-3.5 animate-pulse" />
                  Uploading attachment (up to 1GB supported)...
                </span>
                <span>{uploadingProgress}%</span>
              </div>
              <div className="w-full bg-[#CFE4D7] dark:bg-[#2C523D] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#226144] dark:bg-emerald-400 h-full transition-all duration-200"
                  style={{ width: `${uploadingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Staged Attachments Pills */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2 p-2.5 bg-[#FAF7F2] dark:bg-[#111613] rounded-xl border border-[#E6DFD3] dark:border-[#2B332E]">
              {attachments.map((att, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#181D1A] border border-[#DFD6C7] dark:border-[#2E3732] text-xs shadow-2xs"
                >
                  {att.type === 'image' && <ImageIcon className="w-4 h-4 text-sky-600" />}
                  {att.type === 'archive' && <FileArchive className="w-4 h-4 text-amber-600" />}
                  {att.type === 'video' && <Film className="w-4 h-4 text-purple-600" />}
                  {att.type !== 'image' && att.type !== 'archive' && att.type !== 'video' && (
                    <FileCheck className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                  )}

                  <span className="font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate max-w-xs">
                    {att.name}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 font-mono font-bold">
                    {att.size}
                  </span>

                  <button
                    onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-[#8C8375] hover:text-rose-600 font-bold ml-1 cursor-pointer"
                    title="Remove attachment"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 text-[#666055] dark:text-[#9CA89F]">
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#FAF7F2] dark:bg-[#1E2521] hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] border border-[#E0D7C8] dark:border-[#2B332E] text-[#226144] dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                title="Attach file up to 1GB"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span className="sm:hidden">Attach</span>
                <span className="hidden sm:inline">Attach File (1GB max)</span>
              </button>

              <button
                type="button"
                onClick={() => handleInsertFormatting('**', '**')}
                className="p-1 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleInsertFormatting('```\n', '\n```')}
                className="p-1 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
                title="Code block"
              >
                <Code className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowMentionSuggestions(!showMentionSuggestions)}
                className="p-1 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] text-xs font-bold cursor-pointer"
                title="Mention group member"
              >
                @
              </button>
            </div>

            {/* Emoji Picker */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                  showEmojiPicker
                    ? 'bg-[#EAE2D3] dark:bg-[#262F2A] border-[#DFD6C7] dark:border-[#344039] text-[#226144] dark:text-emerald-300'
                    : 'bg-[#FAF7F2] dark:bg-[#1E2521] border-[#E0D7C8] dark:border-[#2B332E] text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A]'
                }`}
                title="Open Emoji Palette"
              >
                <Smile className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="hidden sm:inline">Emojis</span>
              </button>

              {showEmojiPicker && (
                <div className="absolute right-0 bottom-full mb-2 bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#DFD6C7] dark:border-[#2B332E] shadow-2xl rounded-2xl p-3 w-[min(calc(100vw-1.5rem),18rem)] max-h-80 overflow-y-auto z-40 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E6DFD3] dark:border-[#2B332E]">
                    <span className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
                      Insert Emoji
                    </span>
                    <button
                      onClick={() => setShowEmojiPicker(false)}
                      className="text-[#8C8375] hover:text-[#2D2A26] dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {EMOJI_CATEGORIES.map((category) => (
                      <div key={category.name}>
                        <div className="text-[10px] font-bold text-[#8C8375] uppercase mb-1">
                          {category.name}
                        </div>
                        <div className="grid grid-cols-6 gap-1">
                          {category.emojis.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => {
                                setInputText((prev) => prev + emoji);
                                textareaRef.current?.focus();
                              }}
                              className="p-1.5 hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] rounded-lg text-lg text-center transition-transform hover:scale-120 cursor-pointer"
                              title={emoji}
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mention Suggestions Popover */}
          {showMentionSuggestions && (
            <div className="mb-2 bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-xl shadow-lg p-2 max-h-40 overflow-y-auto space-y-1">
              <div className="text-[10px] font-bold text-[#8C8375] px-2 uppercase">
                Mention Permitted Member:
              </div>
              {groupMembers.map((m) => (
                <div
                  key={m.id}
                  onClick={() => handleInsertMention(m.name)}
                  className="flex items-center gap-2 p-1.5 hover:bg-[#EFE9DF] dark:hover:bg-[#222B25] rounded-lg cursor-pointer text-xs"
                >
                  <img src={m.avatar} alt={m.name} className="w-5 h-5 rounded-full object-cover" />
                  <span className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF]">{m.name}</span>
                  <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F]">
                    • {m.department}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Textarea & Send Input Form */}
          <form onSubmit={handleSendMessage} className="relative">
            <textarea
              ref={textareaRef}
              rows={2}
              disabled={isPendingAccount || isSuspendedAccount}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isPendingAccount || isSuspendedAccount
                  ? 'Access awaiting admin approval...'
                  : `Message ${activeGroup.type === 'direct' ? displayChannelName : '#' + displayChannelName}... (Press Enter to send, Shift+Enter for new line)`
              }
              className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2.5 pr-12 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] focus:bg-white dark:focus:bg-[#181E1A] resize-none disabled:opacity-50 placeholder:text-[#9C9487]"
            />

            <button
              type="submit"
              disabled={
                (!inputText.trim() && attachments.length === 0) ||
                isPendingAccount ||
                isSuspendedAccount
              }
              className="absolute right-2.5 bottom-3.5 p-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white disabled:opacity-40 disabled:hover:bg-[#226144] transition-all shadow-2xs cursor-pointer"
              title="Send Message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-[#8C8375] dark:text-[#7E8A82] px-1">
            <span className="truncate">
              <span className="sm:hidden">Up to 1GB attachments • Emojis enabled</span>
              <span className="hidden sm:inline">Shift + Enter for new line • Attachments up to 1GB • Emojis enabled</span>
            </span>
            <span className="hidden sm:inline font-mono shrink-0">Enterprise TLS Encryption</span>
          </div>
        </div>
      )}
    </div>
  );
};
