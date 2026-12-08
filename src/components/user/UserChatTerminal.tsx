import React from 'react';
import { useChat } from '../../context/ChatContext';
import {
  Hash,
  Lock,
  Clock,
  Plus,
  Headphones,
  Laptop,
  Award,
  Camera,
  Phone,
  PhoneCall,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import { ChatArea } from '../chat/ChatArea';
import { MemberInspector } from '../chat/MemberInspector';
import { getDmPartner, getPresenceColor, sortGroupsByRecent } from '../../utils/chatHelpers';

export const UserChatTerminal: React.FC = () => {
  const {
    currentUser,
    groups,
    activeGroupId,
    setActiveGroupId,
    setIsDirectMessageModalOpen,
    setIsCreateGroupOpen,
    setIsCallDirectoryOpen,
    openHtMeet,
    users,
    openAdminHelpdesk,
    openUserProfile,
    isAdmin,
    setIsChangeProfilePicOpen,
    setIsSecurityDeviceModalOpen,
    setPortalMode,
    joinPublicGroup,
    requestGroupAccess,
    requests,
    sendMessage,
    isSidebarOpen,
    setIsSidebarOpen,
    isChatFullScreen,
    isGroupCreatedByTL,
    getGroupUnreadCount,
    getGroupLastActivityMs,
  } = useChat();

  const sortByRecent = <T extends (typeof groups)[number]>(list: T[]) =>
    sortGroupsByRecent(list, getGroupLastActivityMs);

  const helpdeskGroup = groups.find((g) => g.isAdminHelpdesk);
  const helpdeskUnread = helpdeskGroup ? getGroupUnreadCount(helpdeskGroup) : 0;

  // Public channels (sorted with recent messages at the top)
  const publicChannels = sortByRecent(groups.filter((g) => g.type === 'public'));

  // Private groups: permitted vs unpermitted (sorted with recent messages at the top)
  const permittedPrivateGroups = sortByRecent(
    groups.filter((g) => g.type === 'private' && (g.memberIds.includes(currentUser.id) || isAdmin))
  );
  const otherPrivateGroups = sortByRecent(
    groups.filter((g) => g.type === 'private' && !g.memberIds.includes(currentUser.id) && !isAdmin)
  );

  // User Direct Messages (sorted with recent messages at the top)
  const userDirectMessages = sortByRecent(
    groups.filter((g) => g.type === 'direct' && (g.memberIds.includes(currentUser.id) || isAdmin))
  );

  // Chats with unread new messages (excluding helpdesk which has its own pinned button above)
  const unreadChats = sortByRecent(
    groups.filter(
      (g) =>
        !g.isAdminHelpdesk &&
        (isAdmin || g.type === 'public' || g.memberIds.includes(currentUser.id)) &&
        getGroupUnreadCount(g) > 0
    )
  );

  const isCurrentSuspended = currentUser.status === 'suspended';
  const isIntern = currentUser.role === 'intern';

  const closeSidebarOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleSelectChannel = (groupId: string) => {
    setActiveGroupId(groupId);
    closeSidebarOnMobile();
  };

  const handleRequestPromotion = () => {
    sendMessage(
      'group-admin-helpdesk',
      `🎓 Hello Admin Nova Hamo Tech, I have completed my active onboarding roadmap in ${currentUser.department} and would like to formally request an evaluation for role promotion to Full Employee!`
    );
    handleSelectChannel('group-admin-helpdesk');
  };

  return (
    <div
      className={
        isChatFullScreen
          ? 'fixed inset-0 z-40 h-[100dvh] w-full flex min-w-0 overflow-hidden bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] transition-colors'
          : 'relative flex-1 flex min-w-0 overflow-hidden bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] transition-colors'
      }
    >
      {/* Left User Navigation Sidebar (Hidden in Full Screen; Overlay Drawer on Mobile, Docked Sidebar on Desktop) */}
      {!isChatFullScreen && isSidebarOpen && (
        <>
          <div
            className="md:hidden fixed inset-x-0 bottom-0 top-14 z-30 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 top-14 z-40 w-[min(86vw,17.5rem)] md:static md:top-auto md:z-auto md:w-68 bg-[#F7F2E8] dark:bg-[#161B18] border-r border-[#E6DFD3] dark:border-[#2B332E] flex flex-col h-[calc(100dvh-3.5rem)] md:h-full select-none shrink-0 shadow-2xl md:shadow-none animate-in slide-in-from-left-2 duration-150">
            {/* Company Organization Branding Header with Logo */}
            <div className="px-3.5 py-3 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white dark:bg-[#1F2622] border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xs flex items-center justify-center p-0.5 shrink-0 ring-1 ring-[#226144]/15 overflow-hidden">
                  <img
                    src="/company-logo.jpg"
                    alt="Company Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate">
                    NovaHomo Tech
                  </h2>
                  <p className="text-[10px] text-[#5C554E] dark:text-[#9CA89F] truncate">
                    Internal Communications
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                className="md:hidden p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] cursor-pointer shrink-0"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

          {/* User Profile & Shift Info */}
          <div className="p-3.5 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A]">
            <div className="flex items-center gap-2.5">
              <div className="relative group shrink-0">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className={`w-10 h-10 rounded-full object-cover ring-2 ring-[#226144]/30 group-hover:ring-[#226144] ${
                    isCurrentSuspended ? 'grayscale' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setIsChangeProfilePicOpen(true, currentUser)}
                  className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white cursor-pointer"
                  title="Change Profile Picture"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <span
                  className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#181D1A] ${
                    isCurrentSuspended ? 'bg-rose-500' : getPresenceColor(currentUser.presence)
                  }`}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => openUserProfile(currentUser)}
                    className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate hover:underline cursor-pointer text-left"
                    title="View profile & mobile number"
                  >
                    {currentUser.name}
                  </button>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase ${
                      currentUser.role === 'admin'
                        ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                        : currentUser.role === 'tl'
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                        : currentUser.role === 'employee'
                        ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    }`}
                  >
                    {currentUser.role}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5 text-[10px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
                  <Phone className="w-2.5 h-2.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                  <button
                    type="button"
                    onClick={() => openUserProfile(currentUser)}
                    className="truncate hover:underline cursor-pointer"
                    title="View or update your mobile number"
                  >
                    {currentUser.phone || 'Add mobile number'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openUserProfile(currentUser)}
                    className="text-[10px] text-[#226144] dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                  >
                    Profile &amp; Password
                  </button>
                  <span className="text-[#A89F91]">·</span>
                  <button
                    type="button"
                    onClick={() => setIsChangeProfilePicOpen(true, currentUser)}
                    className="text-[10px] text-[#226144] dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                  >
                    Photo
                  </button>
                  <span className="text-[#A89F91]">·</span>
                  <button
                    type="button"
                    onClick={() => setIsSecurityDeviceModalOpen(true)}
                    className="text-[10px] text-[#226144] dark:text-emerald-400 hover:underline font-bold cursor-pointer flex items-center gap-0.5"
                  >
                    <Smartphone className="w-2.5 h-2.5" />
                    <span>Device &amp; QR</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Today's Logged in Hours pill */}
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 text-[#226144] dark:text-emerald-300 font-medium truncate">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Shift: {currentUser.shiftHours || '09:00 - 17:30'}</span>
              </div>
              <span className="text-[10px] font-bold text-[#226144] dark:text-emerald-300 shrink-0">
                Active
              </span>
            </div>

            {/* Intern Promotion Request Trigger */}
            {isIntern && (
              <button
                onClick={handleRequestPromotion}
                className="mt-2.5 w-full py-1.5 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold text-[11px] transition-all flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>Request Promotion to Employee</span>
              </button>
            )}

            {isCurrentSuspended && (
              <div className="mt-2 p-1.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 text-[10px] font-bold text-center border border-rose-200 dark:border-rose-800">
                Account De-activated by Admin
              </div>
            )}
          </div>

          {/* DIRECT "CHAT TO ADMIN" & PORTAL CALL TERMINAL ACTIONS */}
          <div className="p-3 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#F1EADA] dark:bg-[#1B221E] space-y-2">
            <button
              onClick={() => {
                openAdminHelpdesk();
                closeSidebarOnMobile();
              }}
              className={`w-full py-2.5 px-3 rounded-xl font-bold text-xs shadow-2xs transition-all flex items-center justify-between cursor-pointer ${
                activeGroupId === 'group-admin-helpdesk'
                  ? 'bg-[#226144] text-white shadow-xs'
                  : 'bg-[#FCFAF6] dark:bg-[#181D1A] hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Direct Chat with Admin</span>
              </div>
              <div className="flex items-center gap-1.5">
                {helpdeskUnread > 0 && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {helpdeskUnread}
                  </span>
                )}
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                    activeGroupId === 'group-admin-helpdesk'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]'
                  }`}
                >
                  Live
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                closeSidebarOnMobile();
                setIsCallDirectoryOpen(true);
              }}
              className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-[#FCFAF6] dark:bg-[#181D1A] hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] shadow-2xs transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
                <span>Call Anyone in Portal</span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300">
                Voice / Video
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                closeSidebarOnMobile();
                openHtMeet();
              }}
              className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-[#226144] hover:bg-[#1B4D36] text-white shadow-2xs transition-all flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Video className="w-3.5 h-3.5 text-emerald-200" />
                <span>HT Meet</span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/20 text-white">
                {isAdmin ? 'Host / Join' : 'Video Meet'}
              </span>
            </button>
          </div>

          {/* Permitted Channels Scrollable Area */}
          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {/* Unread / New Messages Quick Section (Recent at top) */}
            {unreadChats.length > 0 && (
              <div>
                <div className="px-2 py-1 text-[11px] font-bold text-[#226144] dark:text-emerald-400 uppercase tracking-wider flex items-center justify-between">
                  <span>New Messages</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#226144] text-white font-bold">
                    {unreadChats.reduce((acc, c) => acc + getGroupUnreadCount(c), 0)}
                  </span>
                </div>

                <div className="space-y-0.5 mt-1">
                  {unreadChats.map((chat) => {
                    const unread = getGroupUnreadCount(chat);
                    const isActive = activeGroupId === chat.id;
                    const createdByTL = isGroupCreatedByTL(chat);
                    const otherUser = getDmPartner(chat, currentUser.id, users);
                    const chatLabel =
                      chat.type === 'direct' ? otherUser?.name || chat.name : chat.name;

                    return (
                      <button
                        key={`unread-${chat.id}`}
                        type="button"
                        onClick={() => handleSelectChannel(chat.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#226144] dark:text-emerald-300 font-bold border-l-2 border-[#226144]'
                            : 'bg-[#EAF3ED]/60 dark:bg-[#1F3A2B]/50 text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#DDECE2] dark:hover:bg-[#254534]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {chat.type === 'direct' ? (
                            <img
                              src={
                                otherUser?.avatar ||
                                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                              }
                              alt={chatLabel}
                              className="w-4 h-4 rounded-full object-cover shrink-0"
                            />
                          ) : chat.type === 'private' ? (
                            <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          ) : (
                            <Hash className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1 text-left">
                            <span className="truncate block">{chatLabel}</span>
                            {createdByTL && (
                              <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 block leading-tight">
                                created by TL
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#226144] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ml-1">
                          {unread}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Public Group Channels */}
            <div>
              <div className="px-2 py-1 text-[11px] font-bold text-[#8C8375] dark:text-[#7E8A82] uppercase tracking-wider flex items-center justify-between">
                <span>Public Groups (Open)</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-normal">{publicChannels.length}</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsCreateGroupOpen(true)}
                      className="p-0.5 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
                      title="Create New Group"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-0.5 mt-1">
                {publicChannels.map((channel) => {
                  const isActive = activeGroupId === channel.id;
                  const isMember = channel.memberIds.includes(currentUser.id);
                  const unread = getGroupUnreadCount(channel);
                  const createdByTL = isGroupCreatedByTL(channel);

                  return (
                    <div
                      key={channel.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                        isActive
                          ? 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#226144] dark:text-emerald-300 font-bold border-l-2 border-[#226144]'
                          : unread > 0
                          ? 'text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521]'
                          : 'font-medium text-[#544F45] dark:text-[#B8B4AC] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521]'
                      }`}
                    >
                      <button
                        onClick={() => handleSelectChannel(channel.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <Hash className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <span className="truncate block">{channel.name}</span>
                          {createdByTL && (
                            <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 block leading-tight">
                              created by TL
                            </span>
                          )}
                        </div>
                      </button>

                      {unread > 0 ? (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#226144] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ml-1">
                          {unread}
                        </span>
                      ) : !isMember ? (
                        <button
                          onClick={() => joinPublicGroup(channel.id)}
                          className="px-2 py-0.5 rounded bg-[#226144] text-white text-[10px] font-bold hover:bg-[#1B4D36] transition-colors shrink-0 ml-1 cursor-pointer"
                          title="Join this public channel"
                        >
                          Join
                        </button>
                      ) : (
                        <span className="text-[10px] text-[#736B5E] dark:text-[#7E8A82] font-mono shrink-0 ml-1">
                          {channel.memberIds.length}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Private Groups */}
            <div>
              <div className="px-2 py-1 text-[11px] font-bold text-[#8C8375] dark:text-[#7E8A82] uppercase tracking-wider flex items-center justify-between">
                <span>Private Groups (Admin Allowed)</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-normal">
                    {permittedPrivateGroups.length + otherPrivateGroups.length}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsCreateGroupOpen(true)}
                      className="p-0.5 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
                      title="Create New Group"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-0.5 mt-1">
                {permittedPrivateGroups.map((group) => {
                  const isActive = activeGroupId === group.id;
                  const unread = getGroupUnreadCount(group);
                  const createdByTL = isGroupCreatedByTL(group);

                  return (
                    <button
                      key={group.id}
                      onClick={() => handleSelectChannel(group.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#226144] dark:text-emerald-300 font-bold border-l-2 border-[#226144]'
                          : unread > 0
                          ? 'text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521]'
                          : 'font-medium text-[#544F45] dark:text-[#B8B4AC] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] hover:text-[#226144]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
                        <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <span className="truncate block">{group.name}</span>
                          {createdByTL && (
                            <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 block leading-tight">
                              created by TL
                            </span>
                          )}
                        </div>
                      </div>
                      {unread > 0 ? (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#226144] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ml-1">
                          {unread}
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-emerald-200 dark:border-[#2C523D] shrink-0 ml-1">
                          Permitted
                        </span>
                      )}
                    </button>
                  );
                })}

                {otherPrivateGroups.map((group) => {
                  const isPending = requests.some(
                    (r) =>
                      r.userId === currentUser.id &&
                      r.groupId === group.id &&
                      r.status === 'pending'
                  );
                  const createdByTL = isGroupCreatedByTL(group);

                  return (
                    <div
                      key={group.id}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#8C8375] dark:text-[#7E8A82] hover:bg-[#EFE9DF]/50 dark:hover:bg-[#1E2521]"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1 opacity-70">
                        <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <span className="truncate block">{group.name}</span>
                          {createdByTL && (
                            <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 block leading-tight">
                              created by TL
                            </span>
                          )}
                        </div>
                      </div>

                      {isPending ? (
                        <span className="text-[9px] text-amber-700 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 shrink-0 ml-1">
                          Pending
                        </span>
                      ) : (
                        <button
                          onClick={() => requestGroupAccess(group.id)}
                          className="text-[9px] font-bold px-2 py-0.5 rounded bg-[#FAF7F2] dark:bg-[#181D1A] hover:bg-[#226144] hover:text-white text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] transition-colors cursor-pointer shrink-0 ml-1"
                          title="Request permission from Admin to join this private group"
                        >
                          Request
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Direct Messages */}
            <div>
              <div className="flex items-center justify-between px-2 py-1 text-[#8C8375] dark:text-[#7E8A82]">
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  Direct Messages
                </span>
                <button
                  onClick={() => setIsDirectMessageModalOpen(true)}
                  className="p-1 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
                  title="Start DM with colleague"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-0.5 mt-1">
                {userDirectMessages.length === 0 ? (
                  <div className="px-2 py-1.5 text-[11px] text-[#8C8375] italic">
                    No direct conversations yet.
                  </div>
                ) : (
                  userDirectMessages.map((dm) => {
                    const isActive = activeGroupId === dm.id;
                    const unread = getGroupUnreadCount(dm);
                    const otherUser = getDmPartner(dm, currentUser.id, users);

                    return (
                      <button
                        key={dm.id}
                        onClick={() => handleSelectChannel(dm.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#226144] dark:text-emerald-300 font-bold border-l-2 border-[#226144]'
                            : unread > 0
                            ? 'text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521]'
                            : 'font-medium text-[#544F45] dark:text-[#B8B4AC] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] hover:text-[#226144]'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div className="relative">
                            <img
                              src={
                                otherUser?.avatar ||
                                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                              }
                              alt={dm.name}
                              className="w-4 h-4 rounded-full object-cover"
                            />
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ring-1 ring-white dark:ring-[#161B18] ${getPresenceColor(
                                otherUser?.presence || 'offline'
                              )}`}
                            />
                          </div>
                          <span className="truncate">{otherUser?.name || dm.name}</span>
                        </div>
                        {unread > 0 && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#226144] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ml-1">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Bottom Organization Compliance Note */}
          <div className="p-3 border-t border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A] text-[10px] text-[#736B5E] dark:text-[#9CA89F] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Laptop className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
              <span>Terminal Connected</span>
            </div>

            {isAdmin && (
              <button
                onClick={() => setPortalMode('admin')}
                className="text-[10px] font-bold text-[#226144] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Admin Portal →
              </button>
            )}
          </div>
        </aside>
        </>
      )}

      {/* Main Chat Terminal Center */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#FAF7F2] dark:bg-[#111613]">
        <ChatArea />
      </main>

      {/* Right Details Inspector */}
      <MemberInspector />
    </div>
  );
};
