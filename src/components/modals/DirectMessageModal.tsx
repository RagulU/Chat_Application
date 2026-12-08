import React, { useState, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Search, MessageSquare, PhoneCall, Phone } from 'lucide-react';

export const DirectMessageModal: React.FC = () => {
  const { 
    isDirectMessageModalOpen, 
    setIsDirectMessageModalOpen, 
    users, 
    currentUser, 
    startDirectMessage,
    startCall,
  } = useChat();

  const [search, setSearch] = useState('');

  // Available users for DM (excluding current user and only active users)
  const availableUsers = useMemo(() => {
    return users.filter(u => u.id !== currentUser.id && u.status === 'active');
  }, [users, currentUser]);

  const filteredUsers = useMemo(() => {
    return availableUsers.filter(u =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.department.toLowerCase().includes(search.toLowerCase())
    );
  }, [availableUsers, search]);

  if (!isDirectMessageModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-4 sm:px-5 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div>
            <h2 className="text-sm font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
              <span>Direct Conversation</span>
            </h2>
            <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] mt-0.5">
              Select an internal colleague to start a 1-on-1 private chat.
            </p>
          </div>
          <button
            onClick={() => setIsDirectMessageModalOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              placeholder="Search colleagues by name, email or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
            />
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 max-h-80 overflow-y-auto p-2 divide-y divide-[#E6DFD3] dark:divide-[#262E29]">
          {filteredUsers.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#857D73] bg-[#FAF7F2] dark:bg-[#111613] rounded-xl my-2 border border-[#E6DFD3] dark:border-[#2B332E]">
              No matching colleagues found.
            </div>
          ) : (
            filteredUsers.map(user => (
              <div
                key={user.id}
                onClick={() => startDirectMessage(user.id)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#F5EFE6] dark:hover:bg-[#1E2521] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <img src={user.avatar} alt={user.name} className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-[#DFD6C7] dark:ring-[#2E3732]" />
                    <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#FCFAF6] dark:ring-[#181D1A] ${
                      user.presence === 'online' ? 'bg-emerald-500' : 'bg-[#857D73]'
                    }`} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate block">
                      {user.name}
                    </span>
                    <span className="text-[10px] text-[#5C554E] dark:text-[#9CA89F] truncate block">
                      {user.title} • {user.department}
                    </span>
                    {user.phone && (
                      <span className="text-[10px] font-mono text-[#226144] dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-2.5 h-2.5" />
                        <span>{user.phone}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDirectMessageModalOpen(false);
                      startCall(user, 'audio');
                    }}
                    className="p-1.5 text-[#226144] dark:text-emerald-300 bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#CFE4D7] border border-[#CFE4D7] dark:border-[#2C523D] rounded-xl transition-colors cursor-pointer"
                    title={`Call ${user.name}`}
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    className="px-3 py-1.5 text-xs font-bold text-[#226144] dark:text-emerald-300 bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#CFE4D7] border border-[#CFE4D7] dark:border-[#2C523D] rounded-xl transition-colors"
                  >
                    Chat
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};
