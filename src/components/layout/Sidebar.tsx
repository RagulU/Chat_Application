import React, { useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import { Hash, Lock, Headphones, Plus, MessageSquare, PhoneCall, Video, X } from 'lucide-react';
import type { Group } from '../../types';
import { getDmPartner, getPresenceColor, sortGroupsByRecent } from '../../utils/chatHelpers';

interface ChannelRowProps {
  group: Group;
  isActive: boolean;
  unread: number;
  createdByTL: boolean;
  currentUserId: string;
  onSelect: (groupId: string) => void;
  variant?: 'default' | 'unread';
}

const ChannelRow: React.FC<ChannelRowProps> = ({
  group,
  isActive,
  unread,
  createdByTL,
  currentUserId,
  onSelect,
  variant = 'default',
}) => {
  const { users } = useChat();
  const dmPartner = getDmPartner(group, currentUserId, users);
  const label = group.type === 'direct' ? dmPartner?.name || group.name : group.name;

  const rowClasses = isActive
    ? 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#226144] dark:text-emerald-300 font-bold border-l-2 border-[#226144]'
    : variant === 'unread'
    ? 'bg-[#EAF3ED]/60 dark:bg-[#1F3A2B]/50 text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#DDECE2] dark:hover:bg-[#254534]'
    : unread > 0
    ? 'text-[#2D2A26] dark:text-[#EAE6DF] font-bold hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521]'
    : 'font-medium text-[#544F45] dark:text-[#B8B4AC] hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] hover:text-[#226144]';

  return (
    <button
      type="button"
      onClick={() => onSelect(group.id)}
      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors cursor-pointer ${rowClasses}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {group.isAdminHelpdesk ? (
          <Headphones className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
        ) : group.type === 'direct' ? (
          <div className="relative shrink-0">
            <img
              src={
                dmPartner?.avatar ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
              }
              alt={label}
              className="w-4 h-4 rounded-full object-cover"
            />
            {variant !== 'unread' && (
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ring-1 ring-white dark:ring-[#161B18] ${getPresenceColor(
                  dmPartner?.presence || 'offline'
                )}`}
              />
            )}
          </div>
        ) : group.type === 'private' ? (
          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        ) : (
          <Hash className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
        )}

        <div className="min-w-0 flex-1">
          <span className="truncate block">{label}</span>
          {createdByTL && (
            <span className="text-[9px] font-semibold text-indigo-600 dark:text-indigo-300 block leading-tight">
              created by TL
            </span>
          )}
        </div>
      </div>

      {unread > 0 ? (
        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#226144] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
          {unread}
        </span>
      ) : group.type === 'public' ? (
        <span className="text-[10px] text-[#736B5E] dark:text-[#7E8A82] font-mono shrink-0">
          {group.memberIds.length}
        </span>
      ) : null}
    </button>
  );
};

interface ChannelSectionProps {
  title: string;
  groups: Group[];
  emptyText?: string;
  onAdd?: () => void;
  addTitle?: string;
  activeGroupId: string | null;
  isChatTabOpen: boolean;
  currentUserId: string;
  getGroupUnreadCount: (group: Group) => number;
  isGroupCreatedByTL: (group: Group) => boolean;
  onSelect: (groupId: string) => void;
}

const ChannelSection: React.FC<ChannelSectionProps> = ({
  title,
  groups,
  emptyText,
  onAdd,
  addTitle,
  activeGroupId,
  isChatTabOpen,
  currentUserId,
  getGroupUnreadCount,
  isGroupCreatedByTL,
  onSelect,
}) => (
  <div>
    <div className="px-2 py-1 text-[11px] font-bold text-[#8C8375] dark:text-[#7E8A82] uppercase tracking-wider flex items-center justify-between">
      <span>{title}</span>
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-normal">{groups.length}</span>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="p-0.5 hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] rounded text-[#666055] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
            title={addTitle}
          >
            <Plus className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>

    <div className="space-y-0.5 mt-1">
      {groups.length === 0 && emptyText ? (
        <div className="px-2 py-1.5 text-[11px] text-[#8C8375] italic">{emptyText}</div>
      ) : (
        groups.map((group) => (
          <ChannelRow
            key={group.id}
            group={group}
            isActive={isChatTabOpen && activeGroupId === group.id}
            unread={getGroupUnreadCount(group)}
            createdByTL={isGroupCreatedByTL(group)}
            currentUserId={currentUserId}
            onSelect={onSelect}
          />
        ))
      )}
    </div>
  </div>
);

/** Collapsible Chats & Channels sidebar displayed in the Admin Dashboard. */
export const Sidebar: React.FC = () => {
  const {
    currentUser,
    groups,
    activeGroupId,
    setActiveGroupId,
    adminTab,
    setAdminTab,
    setIsSidebarOpen,
    setIsCreateGroupOpen,
    setIsDirectMessageModalOpen,
    setIsCallDirectoryOpen,
    openHtMeet,
    isGroupCreatedByTL,
    getGroupUnreadCount,
    getGroupLastActivityMs,
  } = useChat();

  const isChatTabOpen = adminTab === 'admin-chat';

  const closeSidebarOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const helpdeskGroup = useMemo(
    () => groups.find((g) => g.isAdminHelpdesk) || null,
    [groups]
  );

  const unreadChats = useMemo(
    () =>
      sortGroupsByRecent(
        groups.filter((g) => !g.isAdminHelpdesk && getGroupUnreadCount(g) > 0),
        getGroupLastActivityMs
      ),
    [groups, getGroupUnreadCount, getGroupLastActivityMs]
  );

  const publicChannels = useMemo(
    () =>
      sortGroupsByRecent(
        groups.filter((g) => g.type === 'public' && !g.isAdminHelpdesk),
        getGroupLastActivityMs
      ),
    [groups, getGroupLastActivityMs]
  );

  const privateGroups = useMemo(
    () =>
      sortGroupsByRecent(
        groups.filter((g) => g.type === 'private'),
        getGroupLastActivityMs
      ),
    [groups, getGroupLastActivityMs]
  );

  const directMessages = useMemo(
    () =>
      sortGroupsByRecent(
        groups.filter((g) => g.type === 'direct'),
        getGroupLastActivityMs
      ),
    [groups, getGroupLastActivityMs]
  );

  const handleSelectChannel = (groupId: string) => {
    setActiveGroupId(groupId);
    setAdminTab('admin-chat');
    closeSidebarOnMobile();
  };

  const helpdeskUnread = helpdeskGroup ? getGroupUnreadCount(helpdeskGroup) : 0;

  return (
    <>
      <div
        className="md:hidden fixed inset-x-0 bottom-0 top-14 z-30 bg-black/45 backdrop-blur-[1px]"
        onClick={() => setIsSidebarOpen(false)}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 left-0 top-14 z-40 w-[min(84vw,17rem)] md:static md:top-auto md:z-auto md:w-64 bg-[#F7F2E8] dark:bg-[#161B18] border-r border-[#E6DFD3] dark:border-[#2B332E] flex flex-col h-[calc(100dvh-3.5rem)] md:h-full select-none shrink-0 shadow-2xl md:shadow-none animate-in slide-in-from-left-2 duration-150">
        <div className="px-3.5 py-3 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D2A26] dark:text-[#EAE6DF] truncate">
              Channels & Chats
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                closeSidebarOnMobile();
                openHtMeet();
              }}
              className="p-1.5 md:p-1 rounded-lg hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-400 transition-colors cursor-pointer"
              title="Open HT Meet Video Conference"
            >
              <Video className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                closeSidebarOnMobile();
                setIsCallDirectoryOpen(true);
              }}
              className="p-1.5 md:p-1 rounded-lg hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] text-[#226144] dark:text-emerald-400 transition-colors cursor-pointer"
              title="Call Anyone in Portal"
            >
              <PhoneCall className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                closeSidebarOnMobile();
                setIsCreateGroupOpen(true);
              }}
              className="p-1.5 md:p-1 rounded-lg hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144] transition-colors cursor-pointer"
              title="Create New Group"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden p-1.5 rounded-lg hover:bg-[#EFE9DF] dark:hover:bg-[#1E2521] text-[#5C554E] dark:text-[#9CA89F] cursor-pointer"
              aria-label="Close channels drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

      {helpdeskGroup && (
        <div className="p-3 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#F1EADA] dark:bg-[#1B221E]">
          <button
            type="button"
            onClick={() => handleSelectChannel(helpdeskGroup.id)}
            className={`w-full py-2 px-3 rounded-xl font-bold text-xs shadow-2xs transition-all flex items-center justify-between cursor-pointer ${
              isChatTabOpen && activeGroupId === helpdeskGroup.id
                ? 'bg-[#226144] text-white shadow-xs'
                : 'bg-[#FCFAF6] dark:bg-[#181D1A] hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Headphones className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="truncate">Admin Support Line</span>
            </div>
            {helpdeskUnread > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                {helpdeskUnread}
              </span>
            )}
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {unreadChats.length > 0 && (
          <div>
            <div className="px-2 py-1 text-[11px] font-bold text-[#226144] dark:text-emerald-400 uppercase tracking-wider flex items-center justify-between">
              <span>New Messages</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#226144] text-white font-bold">
                {unreadChats.reduce((acc, c) => acc + getGroupUnreadCount(c), 0)}
              </span>
            </div>
            <div className="space-y-0.5 mt-1">
              {unreadChats.map((chat) => (
                <ChannelRow
                  key={`unread-${chat.id}`}
                  group={chat}
                  isActive={isChatTabOpen && activeGroupId === chat.id}
                  unread={getGroupUnreadCount(chat)}
                  createdByTL={isGroupCreatedByTL(chat)}
                  currentUserId={currentUser.id}
                  onSelect={handleSelectChannel}
                  variant="unread"
                />
              ))}
            </div>
          </div>
        )}

        <ChannelSection
          title="Public Groups"
          groups={publicChannels}
          onAdd={() => setIsCreateGroupOpen(true)}
          addTitle="Create New Group"
          activeGroupId={activeGroupId}
          isChatTabOpen={isChatTabOpen}
          currentUserId={currentUser.id}
          getGroupUnreadCount={getGroupUnreadCount}
          isGroupCreatedByTL={isGroupCreatedByTL}
          onSelect={handleSelectChannel}
        />

        <ChannelSection
          title="Private Groups"
          groups={privateGroups}
          onAdd={() => setIsCreateGroupOpen(true)}
          addTitle="Create New Group"
          activeGroupId={activeGroupId}
          isChatTabOpen={isChatTabOpen}
          currentUserId={currentUser.id}
          getGroupUnreadCount={getGroupUnreadCount}
          isGroupCreatedByTL={isGroupCreatedByTL}
          onSelect={handleSelectChannel}
        />

        <ChannelSection
          title="Direct Messages"
          groups={directMessages}
          emptyText="No direct conversations yet."
          onAdd={() => setIsDirectMessageModalOpen(true)}
          addTitle="Start DM with colleague"
          activeGroupId={activeGroupId}
          isChatTabOpen={isChatTabOpen}
          currentUserId={currentUser.id}
          getGroupUnreadCount={getGroupUnreadCount}
          isGroupCreatedByTL={isGroupCreatedByTL}
          onSelect={handleSelectChannel}
        />
      </div>
    </aside>
    </>
  );
};

export default Sidebar;
