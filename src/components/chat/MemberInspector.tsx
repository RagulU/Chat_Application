import React from 'react';
import { useChat } from '../../context/ChatContext';
import { 
  X, 
  Users, 
  UserPlus, 
  Pin,
  PhoneCall,
} from 'lucide-react';

export const MemberInspector: React.FC = () => {
  const {
    activeGroup,
    isMemberInspectorOpen,
    setIsMemberInspectorOpen,
    isChatFullScreen,
    users, 
    currentUser,
    messages,
    canManageGroupMembers,
    setIsManageMembersOpen,
    isGroupCreatedByTL,
    openUserProfile,
    startCall,
  } = useChat();

  if (!isMemberInspectorOpen || !activeGroup) return null;

  // Permitted group members
  const members = users.filter(u => activeGroup.memberIds.includes(u.id));
  
  // Categorize by online presence
  const onlineMembers = members.filter(m => m.presence === 'online');
  const otherMembers = members.filter(m => m.presence !== 'online');

  // Pinned messages in this channel
  const pinnedMessages = messages.filter(m => m.groupId === activeGroup.id && m.isPinned);

  const hasAdminRights = canManageGroupMembers(activeGroup.id);

  const getPresenceIndicator = (presence: string) => {
    switch (presence) {
      case 'online': return 'bg-[#226144]';
      case 'busy': return 'bg-amber-600';
      case 'away': return 'bg-stone-400';
      default: return 'bg-stone-300';
    }
  };

  return (
    <>
      <div
        className={`lg:hidden fixed inset-x-0 bottom-0 bg-black/45 backdrop-blur-[1px] ${
          isChatFullScreen ? 'top-0 z-[41]' : 'top-14 z-30'
        }`}
        onClick={() => setIsMemberInspectorOpen(false)}
        aria-hidden="true"
      />
      <div
        className={`fixed inset-y-0 right-0 w-[min(88vw,18rem)] lg:static lg:top-auto lg:z-auto lg:w-72 bg-[#FCFAF6] dark:bg-[#161B18] border-l border-[#E6DFD3] dark:border-[#2B332E] flex flex-col lg:h-full shrink-0 select-none text-[#2D2A26] dark:text-[#EAE6DF] shadow-2xl lg:shadow-none ${
          isChatFullScreen ? 'top-0 z-[42] h-[100dvh]' : 'top-14 z-40 h-[calc(100dvh-3.5rem)]'
        }`}
      >
      
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between">
        <h3 className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-2">
          <Users className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
          <span>Channel Details</span>
        </h3>
        <button
          onClick={() => setIsMemberInspectorOpen(false)}
          className="p-1 rounded-lg text-[#8C8375] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EFE9DF] dark:hover:bg-[#222B25] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* About Section */}
        <div>
          <span className="text-[10px] font-bold text-[#8C8375] dark:text-[#7E8A82] uppercase tracking-wider block mb-2">
            About #{activeGroup.name}
          </span>
          <div className="bg-[#F7F2E9] dark:bg-[#1E2521] p-3 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] space-y-2">
            <p className="text-xs text-[#2D2A26] dark:text-[#EAE6DF]">
              {activeGroup.description || 'No description provided.'}
            </p>
            {activeGroup.topic && (
              <div className="pt-2 border-t border-[#E6DFD3] dark:border-[#2B332E]">
                <span className="text-[10px] text-[#8C8375] font-semibold block">Topic:</span>
                <p className="text-xs text-[#544F45] dark:text-[#B8B4AC] italic">
                  "{activeGroup.topic}"
                </p>
              </div>
            )}
            <div className="pt-2 border-t border-[#E6DFD3] dark:border-[#2B332E] text-[10px] text-[#736B5E] dark:text-[#9CA89F] flex items-center justify-between">
              <span>Access Level:</span>
              <span className="font-semibold text-[#2D2A26] dark:text-[#EAE6DF] capitalize">
                {activeGroup.type === 'direct' || activeGroup.type === 'private' ? 'Private' : activeGroup.type}
              </span>
            </div>
            {isGroupCreatedByTL(activeGroup) && (
              <div className="pt-2 border-t border-[#E6DFD3] dark:border-[#2B332E] text-[10px] text-[#736B5E] dark:text-[#9CA89F] flex items-center justify-between">
                <span>Created By:</span>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  created by TL
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Pinned Messages Section */}
        {pinnedMessages.length > 0 && (
          <div>
            <span className="text-[10px] font-bold text-[#8C8375] uppercase tracking-wider block mb-2 flex items-center gap-1">
              <Pin className="w-3 h-3 text-amber-700" />
              <span>Pinned Items ({pinnedMessages.length})</span>
            </span>
            <div className="space-y-2">
              {pinnedMessages.map(msg => (
                <div 
                  key={msg.id}
                  className="p-2.5 bg-[#FAF3E6] border border-[#EADFC9] rounded-lg text-xs"
                >
                  <p className="text-[#2D2A26] line-clamp-3">
                    {msg.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Permitted Members Section */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-[#8C8375] uppercase tracking-wider block">
              Permitted Members ({members.length})
            </span>
            {hasAdminRights && (
              <button
                onClick={() => setIsManageMembersOpen(true, activeGroup)}
                className="text-[11px] font-bold text-[#226144] hover:underline flex items-center gap-1"
              >
                <UserPlus className="w-3 h-3" />
                <span>Manage</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            
            {/* Online Members */}
            {onlineMembers.length > 0 && (
              <div>
                <span className="text-[10px] text-[#8C8375] font-semibold block mb-1">
                  Online — {onlineMembers.length}
                </span>
                <div className="space-y-1">
                  {onlineMembers.map(member => {
                    const isGroupAdmin = activeGroup.adminIds.includes(member.id);
                    return (
                      <div
                        key={member.id}
                        onClick={() => openUserProfile(member)}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-[#F5EFE6] dark:hover:bg-[#1E2521] cursor-pointer"
                        title="Click to view profile"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative">
                            <img src={member.avatar} alt={member.name} className="w-6 h-6 rounded-full object-cover" />
                            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#226144] ring-1 ring-white dark:ring-[#161B18]" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-[#2D2A26] dark:text-[#EAE6DF] truncate block hover:underline">
                              {member.name}
                            </span>
                            <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] truncate block">
                              {member.title}
                            </span>
                            {member.phone && (
                              <span className="text-[9px] font-mono text-[#226144] dark:text-emerald-400 truncate block">
                                {member.phone}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isGroupAdmin && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] rounded shrink-0">
                              {member.role === 'tl' ? 'TL' : 'Admin'}
                            </span>
                          )}
                          {member.id !== currentUser.id && member.status === 'active' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startCall(member, 'audio');
                              }}
                              className="p-1 rounded-md bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] cursor-pointer"
                              title={`Call ${member.name}`}
                            >
                              <PhoneCall className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Offline / Other Members */}
            {otherMembers.length > 0 && (
              <div>
                <span className="text-[10px] text-[#8C8375] font-semibold block mb-1">
                  Offline / Away — {otherMembers.length}
                </span>
                <div className="space-y-1">
                  {otherMembers.map(member => {
                    const isGroupAdmin = activeGroup.adminIds.includes(member.id);
                    return (
                      <div
                        key={member.id}
                        onClick={() => openUserProfile(member)}
                        className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-[#F5EFE6] dark:hover:bg-[#1E2521] opacity-75 cursor-pointer"
                        title="Click to view profile"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative">
                            <img src={member.avatar} alt={member.name} className="w-6 h-6 rounded-full object-cover grayscale" />
                            <span className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full ring-1 ring-white dark:ring-[#161B18] ${getPresenceIndicator(member.presence)}`} />
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-[#2D2A26] dark:text-[#EAE6DF] truncate block hover:underline">
                              {member.name}
                            </span>
                            <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] truncate block">
                              {member.title}
                            </span>
                            {member.phone && (
                              <span className="text-[9px] font-mono text-[#226144] dark:text-emerald-400 truncate block">
                                {member.phone}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isGroupAdmin && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 bg-[#EFE9DF] dark:bg-[#222B25] text-[#544F45] dark:text-[#C8C3BA] rounded shrink-0">
                              {member.role === 'tl' ? 'TL' : 'Admin'}
                            </span>
                          )}
                          {member.id !== currentUser.id && member.status === 'active' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startCall(member, 'audio');
                              }}
                              className="p-1 rounded-md bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] cursor-pointer"
                              title={`Call ${member.name}`}
                            >
                              <PhoneCall className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
    </>
  );
};
