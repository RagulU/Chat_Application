import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Edit3, Mail, KeyRound, Phone, BadgeCheck } from 'lucide-react';
import type { UserRole, UserStatus } from '../../types';
import { DEPARTMENTS, getDepartmentOptions } from '../../utils/chatHelpers';

export const EditUserModal: React.FC = () => {
  const { isEditUserModalOpen, setIsEditUserModalOpen, userToEdit, updateUser, setIsChangeProfilePicOpen } = useChat();

  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [role, setRole] = useState<UserRole>('employee');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<UserStatus>('active');
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:30 PM');

  useEffect(() => {
    if (userToEdit) {
      setEmployeeId(userToEdit.employeeId || '');
      setName(userToEdit.name);
      setUsername(userToEdit.username || userToEdit.email.split('@')[0]);
      setEmail(userToEdit.email);
      setPhone(userToEdit.phone || '');
      setPassword('');
      setDepartment(userToEdit.department);
      setRole(userToEdit.role);
      setTitle(userToEdit.title);
      setStatus(userToEdit.status);
      setShiftHours(userToEdit.shiftHours || '09:00 AM - 05:30 PM');
    }
  }, [userToEdit, isEditUserModalOpen]);

  if (!isEditUserModalOpen || !userToEdit) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    const updates: Partial<typeof userToEdit> = {
      employeeId: employeeId.trim(),
      name: name.trim(),
      username: username.trim().toLowerCase().replace(/[@\s]/g, ''),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      department,
      role,
      title: title.trim(),
      status,
      shiftHours
    };
    if (password.trim()) {
      updates.password = password.trim();
    }

    updateUser(userToEdit.id, updates);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] border border-[#CFE4D7] flex items-center justify-center text-[#226144]">
              <Edit3 className="w-5 h-5 text-[#226144]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D2A26]">
                Update User Attributes
              </h2>
              <p className="text-xs text-[#5C554E]">
                Modify credentials, designated role, department, and account status
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsEditUserModalOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          
          {/* User Avatar & Quick Change */}
          <div className="flex items-center gap-3 p-3 bg-[#F7F2E8] rounded-xl border border-[#E6DFD3]">
            <img 
              src={userToEdit.avatar} 
              alt={userToEdit.name} 
              className="w-12 h-12 rounded-full object-cover ring-2 ring-[#226144]/30 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#2D2A26] truncate">{userToEdit.name}</p>
              <p className="text-[10px] text-[#736B5E] truncate">@{userToEdit.username || userToEdit.email.split('@')[0]}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsChangeProfilePicOpen(true, userToEdit);
              }}
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#226144] text-white hover:bg-[#1B4D36] transition-colors cursor-pointer shrink-0"
            >
              Change Photo
            </button>
          </div>

          {/* Employee ID, Full Name & Mobile Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] mb-1.5">
                Employee ID
              </label>
              <div className="relative">
                <BadgeCheck className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. EMP1001"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] mb-1.5">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] mb-1.5">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  placeholder="e.g. +91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Username & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Username
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#857D73] text-xs font-mono">@</span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-7 pr-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Corporate Email
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Password & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                Reset Password (Optional)
              </label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Leave blank to keep current"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Account Clearance Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
              >
                <option value="active">Active (Full Access)</option>
                <option value="suspended">Suspended (Deactivated)</option>
                <option value="pending">Pending Approval</option>
              </select>
            </div>
          </div>

          {/* Role & Department */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Role Tier
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
              >
                <option value="intern">🎓 Intern</option>
                <option value="employee">💼 Employee</option>
                <option value="tl">👑 TL (Team Leader)</option>
                <option value="moderator">Moderator</option>
                <option value="admin">🛡️ Administrator</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
              >
                {getDepartmentOptions(department).map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Job Title */}
          <div>
            <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
              Designated Job Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#E6DFD3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsEditUserModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] hover:bg-[#EAE2D3] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-md shadow-[#226144]/20 transition-all flex items-center gap-1.5"
            >
              <Edit3 className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
