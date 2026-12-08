import React, { useState, useEffect, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  X,
  Search,
  Phone,
  PhoneCall,
  Video,
  Clock,
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
} from 'lucide-react';
import type { UserRole } from '../../types';

const ROLE_BADGE_MAP: Record<UserRole, { label: string; cls: string }> = {
  admin: {
    label: 'ADMIN',
    cls: 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  },
  tl: {
    label: 'TL',
    cls: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
  },
  employee: {
    label: 'EMPLOYEE',
    cls: 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]',
  },
  intern: {
    label: 'INTERN',
    cls: 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  moderator: {
    label: 'MOD',
    cls: 'bg-[#EAE2D3] dark:bg-[#222B25] text-[#544F45] dark:text-[#C8C3BA] border-[#DFD6C7] dark:border-[#2E3732]',
  },
};

export const CallDirectoryModal: React.FC = () => {
  const {
    isCallDirectoryOpen,
    setIsCallDirectoryOpen,
    users,
    currentUser,
    startCall,
    callHistory,
    refreshCallHistory,
    openUserProfile,
  } = useChat();

  const [tab, setTab] = useState<'directory' | 'recent'>('directory');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (isCallDirectoryOpen) {
      refreshCallHistory();
    }
  }, [isCallDirectoryOpen, refreshCallHistory]);

  const callableUsers = useMemo(() => {
    return users.filter(
      (u) => u.id !== currentUser.id && u.status === 'active'
    );
  }, [users, currentUser.id]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return callableUsers;
    return callableUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.department && u.department.toLowerCase().includes(q)) ||
        (u.phone && u.phone.toLowerCase().includes(q))
    );
  }, [callableUsers, search]);

  if (!isCallDirectoryOpen) return null;

  return (
    <div
      onClick={() => setIsCallDirectoryOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A26]/45 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Portal Call Directory"
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-2xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] flex items-center justify-center text-[#226144] dark:text-emerald-400">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                Portal Voice & Video Calls
              </h2>
              <p className="text-[11px] text-[#5C554E] dark:text-[#9CA89F]">
                Anyone in the organization can call Admin, TL, Employees, or Interns
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCallDirectoryOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#E6DFD3] dark:border-[#2B332E] px-5 bg-[#FCFAF6] dark:bg-[#181D1A] gap-4">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'directory'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            All Members ({callableUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('recent')}
            className={`py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'recent'
                ? 'border-[#226144] text-[#226144] dark:text-emerald-400 dark:border-emerald-400'
                : 'border-transparent text-[#666055] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Recent Calls ({callHistory.length})</span>
          </button>
        </div>

        {/* Search */}
        {tab === 'directory' && (
          <div className="p-3.5 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#181D1A]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                placeholder="Search by name, role, department, or mobile number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
              />
            </div>
          </div>
        )}

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-2.5 divide-y divide-[#EAE3D6] dark:divide-[#262E29]">
          {tab === 'directory' ? (
            filteredUsers.length === 0 ? (
              <div className="text-center py-10 text-xs text-[#8C8375]">
                No matching members available to call.
              </div>
            ) : (
              filteredUsers.map((user) => {
                const badge = ROLE_BADGE_MAP[user.role] || ROLE_BADGE_MAP.employee;
                return (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F5EFE6] dark:hover:bg-[#1E2521] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="w-10 h-10 rounded-full object-cover ring-1 ring-[#DFD6C7] dark:ring-[#2E3732]"
                        />
                        <span
                          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-[#FCFAF6] dark:ring-[#181D1A] ${
                            user.presence === 'online'
                              ? 'bg-[#226144]'
                              : user.presence === 'busy'
                              ? 'bg-amber-500'
                              : 'bg-stone-400'
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openUserProfile(user)}
                            className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] hover:underline truncate cursor-pointer"
                          >
                            {user.name}
                          </button>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#5C554E] dark:text-[#9CA89F] truncate">
                          {user.title} • {user.department}
                        </div>
                        <div className="text-[10px] font-mono text-[#736B5E] dark:text-[#9CA89F] mt-0.5 flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 text-[#226144] dark:text-emerald-400" />
                          {user.phone ? (
                            <a
                              href={`tel:${user.phone}`}
                              className="hover:underline text-[#226144] dark:text-emerald-400"
                              title="Dial mobile number"
                            >
                              {user.phone}
                            </a>
                          ) : (
                            <span className="italic opacity-75">No mobile set</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startCall(user, 'audio')}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                        title={`Voice call ${user.name}`}
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startCall(user, 'video')}
                        className="p-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] dark:hover:bg-[#264634] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] transition-colors cursor-pointer"
                        title={`Video call ${user.name}`}
                      >
                        <Video className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )
          ) : callHistory.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#8C8375]">
              No calls recorded yet. Start a voice or video call from the directory!
            </div>
          ) : (
            callHistory.map((item) => {
              const isOutgoing = item.callerId === currentUser.id;
              const partnerId = isOutgoing ? item.calleeId : item.callerId;
              const partnerName = isOutgoing ? item.calleeName : item.callerName;
              const partnerAvatar = isOutgoing ? item.calleeAvatar : item.callerAvatar;
              const partnerPhone = isOutgoing ? item.calleePhone : item.callerPhone;
              const partnerUser = users.find((u) => u.id === partnerId);
              const isMissed = item.status === 'MISSED' || item.status === 'REJECTED';

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F5EFE6] dark:hover:bg-[#1E2521] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={
                        partnerAvatar ||
                        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                      }
                      alt={partnerName}
                      className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-[#DFD6C7] dark:ring-[#2E3732]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {isMissed ? (
                          <PhoneMissed className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        ) : isOutgoing ? (
                          <PhoneOutgoing className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
                        ) : (
                          <PhoneIncoming className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        )}
                        <span className="text-xs font-bold truncate">{partnerName}</span>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-[#EFE9DF] dark:bg-[#222B25] text-[#5C554E] dark:text-[#9CA89F]">
                          {item.callType}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] flex items-center gap-2 mt-0.5">
                        <span className="capitalize">{item.status.toLowerCase()}</span>
                        <span>•</span>
                        <span>{new Date(item.startedAt).toLocaleString()}</span>
                        {partnerPhone && <span>• {partnerPhone}</span>}
                      </div>
                    </div>
                  </div>

                  {partnerUser && partnerUser.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => startCall(partnerUser, item.callType)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#EAF3ED] dark:bg-[#1F3A2B] hover:bg-[#D5EAD9] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <PhoneCall className="w-3 h-3" />
                      <span>Call Again</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
