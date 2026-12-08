import React, { useState, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import { 
  X, 
  Users, 
  UserPlus, 
  UserMinus, 
  ShieldCheck, 
  Search, 
  Trash2, 
  Hash, 
  Lock, 
  Check, 
  Settings, 
  AlertTriangle 
} from 'lucide-react';

export const ManageMembersModal: React.FC = () => {
  const { 
    isManageMembersOpen, 
    setIsManageMembersOpen, 
    selectedGroupForManage, 
    activeGroup, 
    users, 
    currentUser, 
    canManageGroupMembers, 
    addMembersToGroup, 
    removeMemberFromGroup, 
    toggleGroupAdmin, 
    deleteGroup, 
    updateGroup 
  } = useChat();

  const [activeTab, setActiveTab] = useState<'members' | 'add' | 'settings'>('members');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [candidateSearchQuery, setCandidateSearchQuery] = useState('');
  const [selectedCandidatesToAdd, setSelectedCandidatesToAdd] = useState<string[]>([]);
  const [topicInput, setTopicInput] = useState('');

  // Target group being managed
  const group = selectedGroupForManage || activeGroup;

  // Initialize topic input when group changes
  React.useEffect(() => {
    if (group) {
      setTopicInput(group.topic || '');
    }
  }, [group]);

  // Current members of this group
  const groupMembers = useMemo(() => {
    if (!group) return [];
    return users.filter(u => group.memberIds.includes(u.id));
  }, [group, users]);

  // Filtered members list in search
  const filteredGroupMembers = useMemo(() => {
    return groupMembers.filter(m => 
      m.name.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
      m.email.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
      m.department.toLowerCase().includes(memberSearchQuery.toLowerCase())
    );
  }, [groupMembers, memberSearchQuery]);

  // Candidates available to be added (Active users not in group)
  const availableCandidates = useMemo(() => {
    if (!group) return [];
    return users.filter(u => u.status === 'active' && !group.memberIds.includes(u.id));
  }, [group, users]);

  // Filtered candidates in "Add Members" tab
  const filteredCandidates = useMemo(() => {
    return availableCandidates.filter(c =>
      c.name.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(candidateSearchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(candidateSearchQuery.toLowerCase())
    );
  }, [availableCandidates, candidateSearchQuery]);

  if (!isManageMembersOpen || !group) return null;

  const hasAdminPermissions = canManageGroupMembers(group.id);

  const handleToggleCandidate = (userId: string) => {
    setSelectedCandidatesToAdd(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleAddSelectedCandidates = () => {
    if (selectedCandidatesToAdd.length === 0) return;
    addMembersToGroup(group.id, selectedCandidatesToAdd);
    setSelectedCandidatesToAdd([]);
    setActiveTab('members');
  };

  const handleRemoveMember = (userId: string, userName: string) => {
    if (confirm(`Are you sure you want to remove ${userName} from #${group.name}?`)) {
      removeMemberFromGroup(group.id, userId);
    }
  };

  const handleDeleteGroup = () => {
    if (confirm(`Are you sure you want to PERMANENTLY delete #${group.name}? This will remove all message history.`)) {
      deleteGroup(group.id);
      setIsManageMembersOpen(false);
    }
  };

  const handleSaveTopic = () => {
    updateGroup(group.id, { topic: topicInput.trim() });
    alert('Group topic updated successfully.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521]">
          <div>
            <div className="flex items-center gap-2">
              {group.type === 'private' || group.type === 'direct' ? (
                <Lock className="w-4 h-4 text-[#D97706]" />
              ) : (
                <Hash className="w-4 h-4 text-[#226144]" />
              )}
              <h2 className="text-base font-bold text-[#2D2A26]">
                Manage Members: #{group.name}
              </h2>
            </div>
            <p className="text-xs text-[#5C554E] mt-0.5">
              {group.memberIds.length} permitted member(s) • {group.type === 'private' || group.type === 'direct' ? 'Private Restricted Group' : 'Public Channel'}
            </p>
          </div>

          <button
            onClick={() => setIsManageMembersOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#E6DFD3] px-6 bg-[#FCFAF6]">
          <button
            onClick={() => setActiveTab('members')}
            className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'members'
                ? 'border-[#226144] text-[#226144]'
                : 'border-transparent text-[#5C554E] hover:text-[#2D2A26]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Permitted Members ({group.memberIds.length})</span>
          </button>

          {hasAdminPermissions && (
            <button
              onClick={() => setActiveTab('add')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'add'
                  ? 'border-[#226144] text-[#226144]'
                  : 'border-transparent text-[#5C554E] hover:text-[#2D2A26]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Members ({availableCandidates.length} available)</span>
            </button>
          )}

          {hasAdminPermissions && (
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 py-3 px-3 text-xs font-bold border-b-2 transition-all ${
                activeTab === 'settings'
                  ? 'border-[#226144] text-[#226144]'
                  : 'border-transparent text-[#5C554E] hover:text-[#2D2A26]'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Group Settings</span>
            </button>
          )}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* TAB 1: CURRENT MEMBERS */}
          {activeTab === 'members' && (
            <div className="space-y-3">
              {/* Search in group */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter members in this group..."
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
                />
              </div>

              {/* Members List */}
              <div className="divide-y divide-[#E6DFD3]">
                {filteredGroupMembers.map(member => {
                  const isUserGroupAdmin = group.adminIds.includes(member.id);
                  const isCurrent = member.id === currentUser.id;
                  const isCreator = member.id === group.createdById;

                  return (
                    <div key={member.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img 
                          src={member.avatar} 
                          alt={member.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-[#DFD6C7]" 
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#2D2A26] truncate">
                              {member.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[9px] font-bold bg-[#EAE2D3] text-[#5C554E] px-1.5 py-0.5 rounded">
                                You
                              </span>
                            )}
                            {isCreator && (
                              <span className="text-[9px] font-bold bg-[#EAF3ED] text-[#226144] px-1.5 py-0.5 rounded border border-[#CFE4D7]">
                                Creator
                              </span>
                            )}
                            {isUserGroupAdmin ? (
                              <span className="text-[9px] font-bold bg-[#FEF3C7] text-[#B45309] px-1.5 py-0.5 rounded border border-[#FDE68A]">
                                Group Admin
                              </span>
                            ) : (
                              <span className="text-[9px] text-[#857D73]">
                                Member
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-[#5C554E] truncate">
                            {member.title} • {member.department}
                          </p>
                        </div>
                      </div>

                      {/* Member Actions (Only accessible by Group Admin or Org Admin) */}
                      {hasAdminPermissions && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Toggle Admin */}
                          <button
                            type="button"
                            onClick={() => toggleGroupAdmin(group.id, member.id)}
                            className={`p-1.5 rounded-lg border text-xs transition-colors ${
                              isUserGroupAdmin
                                ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
                                : 'bg-[#FAF7F2] border-[#DFD6C7] text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3]'
                            }`}
                            title={isUserGroupAdmin ? 'Demote to regular member' : 'Promote to group admin'}
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </button>

                          {/* Remove from group */}
                          {!isCreator && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member.id, member.name)}
                              className="p-1.5 rounded-lg border border-[#DFD6C7] text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors"
                              title={`Remove ${member.name} from this group`}
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: ADD MEMBERS */}
          {activeTab === 'add' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5C554E]">
                  Select organization members to permit into #{group.name}:
                </span>
                {selectedCandidatesToAdd.length > 0 && (
                  <span className="text-xs font-bold text-[#226144]">
                    {selectedCandidatesToAdd.length} selected
                  </span>
                )}
              </div>

              {/* Search candidate bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search colleagues to add..."
                  value={candidateSearchQuery}
                  onChange={(e) => setCandidateSearchQuery(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
                />
              </div>

              {/* Candidates Checklist */}
              {filteredCandidates.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#857D73] bg-[#FAF7F2] rounded-xl border border-[#E6DFD3]">
                  All active organization members are already in this group.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1.5 border border-[#E6DFD3] rounded-xl p-2 bg-[#FAF7F2]">
                  {filteredCandidates.map(candidate => {
                    const isSelected = selectedCandidatesToAdd.includes(candidate.id);

                    return (
                      <div
                        key={candidate.id}
                        onClick={() => handleToggleCandidate(candidate.id)}
                        className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#EAF3ED] border border-[#CFE4D7]'
                            : 'hover:bg-[#F5EFE6] border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'bg-[#226144] border-[#226144] text-white'
                              : 'border-[#DFD6C7] bg-[#FCFAF6]'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>

                          <img
                            src={candidate.avatar}
                            alt={candidate.name}
                            className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-[#DFD6C7]"
                          />
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#2D2A26] truncate block">
                              {candidate.name}
                            </span>
                            <span className="text-[10px] text-[#5C554E] truncate block">
                              {candidate.title} • {candidate.department}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addMembersToGroup(group.id, [candidate.id]);
                          }}
                          className="text-[11px] font-bold text-[#226144] hover:text-[#1B4D36] bg-[#FCFAF6] border border-[#CFE4D7] px-2.5 py-1 rounded-lg hover:bg-[#EAF3ED] transition-colors"
                        >
                          + Quick Add
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Batch Add Button */}
              {selectedCandidatesToAdd.length > 0 && (
                <button
                  type="button"
                  onClick={handleAddSelectedCandidates}
                  className="w-full py-2.5 bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add {selectedCandidatesToAdd.length} Member(s) to Group</span>
                </button>
              )}
            </div>
          )}

          {/* TAB 3: GROUP SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                  Channel Topic / Description
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    className="flex-1 bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveTopic}
                    className="px-4 py-2 bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    Save
                  </button>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="border border-rose-200 bg-rose-50/70 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-700 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Danger Zone</span>
                </div>
                <p className="text-[11px] text-[#5C554E]">
                  Deleting this group will remove it for all permitted members and erase all associated chat history.
                </p>
                <button
                  type="button"
                  onClick={handleDeleteGroup}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete #{group.name}</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#E6DFD3] bg-[#F7F2E8] flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsManageMembersOpen(false)}
            className="px-4 py-2 text-xs font-bold text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3] rounded-xl transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
