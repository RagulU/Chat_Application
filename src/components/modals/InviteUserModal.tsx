import React, { useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, UserPlus, Mail, ShieldCheck, Clock, KeyRound, Phone, Briefcase, GraduationCap, AlertCircle, BadgeCheck } from 'lucide-react';
import { DEPARTMENTS } from '../../utils/chatHelpers';

export const InviteUserModal: React.FC = () => {
  const { isInviteUserOpen, setIsInviteUserOpen, addNewUser } = useChat();

  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [role, setRole] = useState<'intern' | 'employee' | 'tl'>('intern');
  const [title, setTitle] = useState('');
  const [shiftHours, setShiftHours] = useState('09:00 AM - 05:30 PM');
  const [error, setError] = useState('');

  if (!isInviteUserOpen) return null;

  const handleRoleChange = (newRole: 'intern' | 'employee' | 'tl') => {
    setRole(newRole);
    if (
      !title ||
      title.includes('Intern') ||
      title.includes('Engineer') ||
      title.includes('Specialist') ||
      title.includes('Team Leader')
    ) {
      setTitle(
        newRole === 'intern'
          ? `${department} Intern`
          : newRole === 'tl'
          ? `${department} Team Leader`
          : `Staff ${department} Engineer`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!employeeId.trim() || !name.trim() || !username.trim() || !email.trim()) {
      setError('Please fill in all mandatory fields (Employee ID, Full Name, Username, and Email).');
      return;
    }

    const res = await addNewUser({
      employeeId: employeeId.trim(),
      name: name.trim(),
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim() || 'password123',
      department,
      role,
      title:
        title.trim() ||
        (role === 'intern'
          ? `${department} Intern`
          : role === 'tl'
          ? `${department} Team Leader`
          : `Staff ${department} Specialist`),
      phone: phone.trim() || undefined,
      status: 'active',
      shiftHours
    });

    if (res && !res.success && res.error) {
      setError(res.error);
      return;
    }

    // Reset
    setEmployeeId('');
    setName('');
    setUsername('');
    setEmail('');
    setPhone('');
    setPassword('password123');
    setDepartment(DEPARTMENTS[0]);
    setTitle('');
    setRole('intern');
    setError('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#226144] dark:text-emerald-400" />
              <span>Provision User (Intern, Employee or TL)</span>
            </h2>
            <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] mt-0.5">
              Admin / TL: Generate username, corporate email & login credentials.
            </p>
          </div>
          <button
            onClick={() => setIsInviteUserOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Role Selection (Intern, Employee, or TL) */}
          <div>
            <label className="block text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] mb-1.5">
              Select Provisioned Role <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => handleRoleChange('intern')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  role === 'intern'
                    ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
                    : 'border-[#DFD6C7] dark:border-[#2E3732] bg-[#FAF7F2] dark:bg-[#111613] text-[#6B6358] dark:text-[#9CA89F] hover:border-[#226144]'
                }`}
              >
                <div className="flex items-center gap-1 font-bold text-xs text-amber-800 dark:text-amber-300">
                  <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>INTERN</span>
                </div>
                <span className="text-[10px] text-[#7A6E5F] dark:text-[#9CA89F] mt-1">
                  Onboarding track
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('employee')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  role === 'employee'
                    ? 'border-[#226144] bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 ring-2 ring-[#226144]/30'
                    : 'border-[#DFD6C7] dark:border-[#2E3732] bg-[#FAF7F2] dark:bg-[#111613] text-[#6B6358] dark:text-[#9CA89F] hover:border-[#226144]'
                }`}
              >
                <div className="flex items-center gap-1 font-bold text-xs text-[#226144] dark:text-emerald-300">
                  <Briefcase className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                  <span>EMPLOYEE</span>
                </div>
                <span className="text-[10px] text-[#7A6E5F] dark:text-[#9CA89F] mt-1">
                  Full-time staff
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('tl')}
                className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                  role === 'tl'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/30'
                    : 'border-[#DFD6C7] dark:border-[#2E3732] bg-[#FAF7F2] dark:bg-[#111613] text-[#6B6358] dark:text-[#9CA89F] hover:border-indigo-500'
                }`}
              >
                <div className="flex items-center gap-1 font-bold text-xs text-indigo-700 dark:text-indigo-300">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>TL</span>
                </div>
                <span className="text-[10px] text-[#7A6E5F] dark:text-[#9CA89F] mt-1">
                  Team Leader (Admin auth)
                </span>
              </button>
            </div>
          </div>

          {/* Employee ID, Full Name & Mobile Number */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] mb-1.5">
                Employee ID <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <BadgeCheck className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="e.g. EMP1001"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144] font-mono"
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
                placeholder="e.g. Jordan Lee"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!username) {
                    setUsername(e.target.value.toLowerCase().replace(/\s/g, ''));
                  }
                }}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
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
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Username & Corporate Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Username (for Login) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#857D73] text-xs font-mono">@</span>
                <input
                  type="text"
                  required
                  placeholder="jordan"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[@\s]/g, ''))}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-7 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Corporate Email <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="jordan@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Password & Shift Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Initial Password <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="password123"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Shift Schedule
              </label>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shiftHours}
                  onChange={(e) => setShiftHours(e.target.value)}
                  className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
                />
              </div>
            </div>
          </div>

          {/* Department & Job Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setTitle(
                    role === 'intern'
                      ? `${e.target.value} Intern`
                      : role === 'tl'
                      ? `${e.target.value} Team Leader`
                      : `Staff ${e.target.value} Specialist`
                  );
                }}
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] focus:outline-none focus:border-[#226144]"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2D2A26] mb-1.5">
                Designated Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  role === 'intern'
                    ? `${department} Intern`
                    : role === 'tl'
                    ? `${department} Team Leader`
                    : `Staff ${department} Specialist`
                }
                className="w-full bg-[#FAF7F2] border border-[#DFD6C7] rounded-xl px-3 py-2 text-xs text-[#2D2A26] placeholder-[#857D73] focus:outline-none focus:border-[#226144]"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[#E6DFD3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsInviteUserOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] hover:bg-[#EAE2D3] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-md shadow-[#226144]/20 transition-all flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              <span>Provision {role.toUpperCase()}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
