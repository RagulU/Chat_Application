import React, { useState, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, KeyRound, Lock, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldAlert } from 'lucide-react';

export const ChangePasswordModal: React.FC = () => {
  const {
    isChangePasswordOpen,
    setIsChangePasswordOpen,
    isFirstLoginPasswordPrompt,
    dismissFirstLoginPrompt,
    changePassword,
    currentUser,
  } = useChat();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isChangePasswordOpen) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setSuccessMsg('');
    }
  }, [isChangePasswordOpen]);

  if (!isChangePasswordOpen) return null;

  const handleClose = () => {
    if (isFirstLoginPasswordPrompt) {
      dismissFirstLoginPrompt();
    } else {
      setIsChangePasswordOpen(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!currentPassword.trim()) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.trim().length < 4) {
      setError('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    setIsSubmitting(true);
    const res = await changePassword(currentPassword, newPassword);
    setIsSubmitting(false);

    if (!res.success) {
      setError(res.error || 'Failed to update password.');
      return;
    }

    setSuccessMsg('Password changed successfully! The Administrator has been notified.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] flex items-center justify-center text-[#226144] dark:text-emerald-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D2A26] dark:text-[#EAE6DF]">
                {isFirstLoginPasswordPrompt ? 'First Login Security Setup' : 'Change Account Password'}
              </h2>
              <p className="text-xs text-[#5C554E] dark:text-[#9CA89F]">
                Signed in as @{currentUser.username || currentUser.email.split('@')[0]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {isFirstLoginPasswordPrompt && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">First Login Password Update</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  You are signing in with an administrator-issued password. Update your password now; the Admin dashboard will show <strong>"Password changed"</strong>.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1.5">
              Current Password <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-10 py-2.5 text-xs focus:outline-none focus:border-[#226144] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#857D73] hover:text-[#2D2A26] dark:hover:text-white cursor-pointer"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">
              New Password <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Minimum 4 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-10 py-2.5 text-xs focus:outline-none focus:border-[#226144] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#857D73] hover:text-[#2D2A26] dark:hover:text-white cursor-pointer"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">
              Confirm New Password <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <KeyRound className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-[#226144] font-mono"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] dark:text-[#9CA89F] hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
            >
              {isFirstLoginPasswordPrompt ? 'Remind Me Later' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold shadow-md shadow-[#226144]/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
