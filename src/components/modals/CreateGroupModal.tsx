import React, { useState, useMemo } from 'react';
import { useChat } from '../../context/ChatContext';
import { 
  X, 
  Hash, 
  Lock, 
  Users, 
  Search, 
  ShieldCheck, 
  Check, 
  Info
} from 'lucide-react';
import type { GroupType } from '../../types';
import { getDepartmentFilterList } from '../../utils/chatHelpers';

export const CreateGroupModal: React.FC = () => {
  const { 
    isCreateGroupOpen, 
    setIsCreateGroupOpen, 
    createGroup, 
    users, 
    currentUser 
  } = useChat();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [topic, setTopic] = useState('');
  const [type, setType] = useState<GroupType>('private');
  const [searchMemberQuery, setSearchMemberQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  
  // Member selection: creator is selected by default
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([currentUser.id]);
  const [designatedAdminIds, setDesignatedAdminIds] = useState<string[]>([currentUser.id]);

  // List unique departments
  const departments = useMemo(() => getDepartmentFilterList(users), [users]);

  // Filtered available members
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      if (user.status !== 'active') return false;
      const matchesSearch = 
        user.name.toLowerCase().includes(searchMemberQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchMemberQuery.toLowerCase()) ||
        user.title.toLowerCase().includes(searchMemberQuery.toLowerCase());
      
      const matchesDept = selectedDept === 'All' || user.department === selectedDept;
      return matchesSearch && matchesDept;
    });
  }, [users, searchMemberQuery, selectedDept]);

  if (!isCreateGroupOpen) return null;

  const handleToggleMember = (userId: string) => {
    if (userId === currentUser.id) return;

    setSelectedMemberIds(prev => {
      if (prev.includes(userId)) {
        setDesignatedAdminIds(admins => admins.filter(id => id !== userId));
        return prev.filter(id => id !== userId);
      } else {
        return [...prev, userId];
      }
    });
  };

  const handleToggleAdmin = (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (userId === currentUser.id) return;

    setDesignatedAdminIds(prev => {
      if (prev.includes(userId)) {
        return prev.filter(id => id !== userId);
      } else {
        if (!selectedMemberIds.includes(userId)) {
          setSelectedMemberIds(members => [...members, userId]);
        }
        return [...prev, userId];
      }
    });
  };

  const handleSelectAllFiltered = () => {
    const allFilteredIds = filteredUsers.map(u => u.id);
    setSelectedMemberIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
  };

  const handleClearFiltered = () => {
    const filteredIds = new Set(filteredUsers.map(u => u.id));
    setSelectedMemberIds(prev => prev.filter(id => id === currentUser.id || !filteredIds.has(id)));
    setDesignatedAdminIds(prev => prev.filter(id => id === currentUser.id || !filteredIds.has(id)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await createGroup({
      name: name.trim(),
      description: description.trim(),
      topic: topic.trim(),
      type,
      memberIds: selectedMemberIds,
      adminIds: designatedAdminIds
    });

    // Reset form
    setName('');
    setDescription('');
    setTopic('');
    setType('private');
    setSelectedMemberIds([currentUser.id]);
    setDesignatedAdminIds([currentUser.id]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-2xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F5EFE6] dark:bg-[#1E2521]">
          <div>
            <h2 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#226144]" />
              <span>Form New Group / Channel</span>
            </h2>
            <p className="text-xs text-[#666055] mt-0.5">
              Specify channel details, access permissions, and select permitted members.
            </p>
          </div>
          <button
            onClick={() => setIsCreateGroupOpen(false)}
            className="p-1 rounded-lg text-[#8C8375] hover:text-[#2D2A26] hover:bg-[#EAE2D3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* Group Name & Privacy */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#544F45] mb-1">
                Group Name <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8375] text-sm font-semibold">
                  #
                </span>
                <input
                  type="text"
                  required
                  placeholder="e.g. project-apollo or security-team"
                  value={name}
                  onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-lg pl-8 pr-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144] focus:bg-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#544F45] mb-1">
                Access & Privacy Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('public')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-bold transition-all ${
                    type === 'public'
                      ? 'border-[#226144] bg-[#EAF3ED] text-[#226144] shadow-2xs'
                      : 'border-[#DFD6C7] text-[#544F45] hover:bg-[#F5EFE6]'
                  }`}
                >
                  <Hash className="w-3.5 h-3.5 text-[#226144]" />
                  <span>Public Channel</span>
                </button>

                <button
                  type="button"
                  onClick={() => setType('private')}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-bold transition-all ${
                    type === 'private'
                      ? 'border-amber-600 bg-[#FBF4E8] text-amber-900 shadow-2xs'
                      : 'border-[#DFD6C7] text-[#544F45] hover:bg-[#F5EFE6]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Private Restricted</span>
                </button>
              </div>
            </div>
          </div>

          {/* Description & Topic */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#544F45] mb-1">
                Description / Purpose
              </label>
              <input
                type="text"
                placeholder="What is the purpose of this group?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-lg px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544F45] mb-1">
                Channel Topic (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Daily standups & release approvals"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-lg px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144] focus:bg-white"
              />
            </div>
          </div>

          {/* Member Selection Section */}
          <div className="border border-[#E6DFD3] rounded-xl p-4 bg-[#F7F2E9] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-[#2D2A26] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#226144]" />
                  <span>Who needs to be in this group? ({selectedMemberIds.length} selected)</span>
                </span>
                <p className="text-[11px] text-[#666055]">
                  Select permitted members. You can also grant them Group Co-Admin privileges.
                </p>
              </div>

              {/* Quick Select Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  className="text-[11px] font-semibold text-[#226144] hover:underline"
                >
                  Select All
                </button>
                <span className="text-[#D0C7B7]">|</span>
                <button
                  type="button"
                  onClick={handleClearFiltered}
                  className="text-[11px] font-semibold text-[#736B5E] hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Search & Department Filters */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#8C8375] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search colleagues by name, role or email..."
                  value={searchMemberQuery}
                  onChange={(e) => setSearchMemberQuery(e.target.value)}
                  className="w-full bg-white border border-[#DFD6C7] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
                />
              </div>

              {/* Department Filter Chips */}
              <div className="flex items-center gap-1 overflow-x-auto py-0.5">
                {departments.map(dept => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                      selectedDept === dept
                        ? 'bg-[#226144] text-white'
                        : 'bg-white border border-[#DFD6C7] text-[#544F45] hover:bg-[#F5EFE6]'
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            {/* Member Check List */}
            <div className="max-h-56 overflow-y-auto space-y-1 bg-[#FCFAF6] rounded-lg border border-[#E6DFD3] p-1">
              {filteredUsers.map(user => {
                const isSelected = selectedMemberIds.includes(user.id);
                const isCreator = user.id === currentUser.id;
                const isGroupAdmin = designatedAdminIds.includes(user.id);

                return (
                  <div
                    key={user.id}
                    onClick={() => handleToggleMember(user.id)}
                    className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#EAF3ED]'
                        : 'hover:bg-[#F5EFE6]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Checkbox */}
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-[#226144] border-[#226144] text-white'
                          : 'border-[#DFD6C7] bg-white'
                      }`}>
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>

                      {/* Avatar & User Details */}
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-[#DCD5C6]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#2D2A26] truncate">
                            {user.name}
                          </span>
                          {isCreator && (
                            <span className="text-[9px] font-bold bg-[#EAF3ED] text-[#226144] border border-[#CFE4D7] px-1 rounded">
                              Creator (You)
                            </span>
                          )}
                          <span className="text-[10px] text-[#736B5E] truncate">
                            • {user.department}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#736B5E] truncate">
                          {user.title}
                        </p>
                      </div>
                    </div>

                    {/* Group Admin Designation Toggle */}
                    {isSelected && (
                      <button
                        type="button"
                        onClick={(e) => handleToggleAdmin(user.id, e)}
                        className={`text-[10px] font-semibold px-2 py-1 rounded-md border flex items-center gap-1 transition-colors ${
                          isGroupAdmin
                            ? 'bg-[#FAF3E6] border-amber-300 text-amber-900'
                            : 'bg-white border-[#DFD6C7] text-[#544F45] hover:bg-[#F5EFE6]'
                        }`}
                        title="Give group admin management rights"
                      >
                        <ShieldCheck className="w-3 h-3 text-amber-600" />
                        <span>{isGroupAdmin ? 'Group Admin' : 'Make Admin'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Helpful RBAC Note */}
            <div className="flex items-start gap-2 text-[11px] text-[#666055] pt-1">
              <Info className="w-3.5 h-3.5 text-[#226144] shrink-0 mt-0.5" />
              <span>
                {type === 'private'
                  ? 'Only the selected members above will have permission to read, post, or view this private group.'
                  : 'This is a public channel. Selected members will be pre-enrolled, and other organization members can also discover and join.'}
              </span>
            </div>
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={() => setIsCreateGroupOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-[#544F45] hover:bg-[#EFE9DF] rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-5 py-2 text-xs font-bold text-white bg-[#226144] hover:bg-[#1B4D36] rounded-xl shadow-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-1.5"
            >
              <Users className="w-4 h-4" />
              <span>Form Group ({selectedMemberIds.length} Members)</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
