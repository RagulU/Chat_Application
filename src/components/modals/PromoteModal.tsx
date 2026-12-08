import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Award, ArrowUpRight, Sparkles, Building, Briefcase } from 'lucide-react';
import type { UserRole } from '../../types';
import { DEPARTMENTS, getDepartmentOptions } from '../../utils/chatHelpers';

export const PromoteModal: React.FC = () => {
  const { isPromoteModalOpen, setIsPromoteModalOpen, userToPromote, promoteUser } = useChat();

  const [targetRole, setTargetRole] = useState<UserRole>('employee');
  const [newTitle, setNewTitle] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);

  useEffect(() => {
    if (userToPromote) {
      const isIntern = userToPromote.role === 'intern';
      setTargetRole(isIntern ? 'employee' : 'tl');
      setNewTitle(
        isIntern
          ? `Full-Time Associate ${userToPromote.department} Engineer`
          : `${userToPromote.department} Team Leader`
      );
      setDepartment(userToPromote.department);
    }
  }, [userToPromote, isPromoteModalOpen]);

  if (!isPromoteModalOpen || !userToPromote) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    promoteUser(userToPromote.id, targetRole, newTitle.trim(), department);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#DFD6C7] dark:border-[#2B332E] w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-800">
              <Award className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D2A26] flex items-center gap-2">
                <span>Promote User Standing</span>
                <Sparkles className="w-4 h-4 text-amber-600" />
              </h2>
              <p className="text-xs text-[#5C554E]">
                Elevate role permissions from Intern to Full Employee
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsPromoteModalOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Member Preview Card */}
        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img 
                src={userToPromote.avatar} 
                alt={userToPromote.name} 
                className="w-12 h-12 rounded-full object-cover ring-2 ring-amber-500/30"
              />
              <div>
                <div className="text-sm font-bold text-[#2D2A26] flex items-center gap-2">
                  {userToPromote.name}
                  <span className="text-xs font-mono text-[#857D73]">(@{userToPromote.username || 'user'})</span>
                </div>
                <div className="text-xs text-[#6B6358]">{userToPromote.email}</div>
                <div className="text-[11px] text-[#7A6E5F] mt-0.5">Current: {userToPromote.title}</div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="text-[10px] text-[#857D73] font-bold uppercase">Current Tier</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                userToPromote.role === 'intern'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-[#226144] border-emerald-200'
              }`}>
                {userToPromote.role}
              </span>
            </div>
          </div>

          {/* Promotion Transition Indicator */}
          <div className="flex items-center justify-center my-1 text-[#226144]">
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF3ED] border border-[#CFE4D7] text-xs font-bold">
              <span>Promotion Elevation</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Target Role */}
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                New Target Role <span className="text-rose-600">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTargetRole('employee')}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    targetRole === 'employee'
                      ? 'border-[#226144] bg-[#EAF3ED] text-[#226144] ring-2 ring-[#226144]/30'
                      : 'border-[#DFD6C7] bg-[#FAF7F2] text-[#6B6358]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs text-[#226144]">
                    <Briefcase className="w-4 h-4 text-[#226144]" />
                    <span>💼 FULL EMPLOYEE</span>
                  </div>
                  <span className="text-[10px] text-[#7A6E5F] mt-1 block">
                    Full-time clearance & tenure
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTargetRole('tl')}
                  className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                    targetRole === 'tl'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/30'
                      : 'border-[#DFD6C7] bg-[#FAF7F2] text-[#6B6358]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-bold text-xs text-indigo-800">
                    <Award className="w-4 h-4 text-indigo-600" />
                    <span>👑 TL (TEAM LEADER)</span>
                  </div>
                  <span className="text-[10px] text-[#7A6E5F] mt-1 block">
                    Full admin & group management authority
                  </span>
                </button>
              </div>
            </div>

            {/* New Title */}
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                New Designated Job Title <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Briefcase className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Full-Time Software Engineer"
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
                />
              </div>
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Department Placement
              </label>
              <div className="relative">
                <Building className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
                >
                  {getDepartmentOptions(department).map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#EAF3ED] border border-[#CFE4D7] text-xs text-[#226144]">
              💡 <strong>Automatic Notification:</strong> Promoting this user will notify them directly in the <strong>#chat-with-admin</strong> terminal channel and elevate their access rights.
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-[#E6DFD3] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsPromoteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] hover:bg-[#EAE2D3] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-md shadow-[#226144]/20 transition-all flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                <span>Confirm & Promote</span>
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
