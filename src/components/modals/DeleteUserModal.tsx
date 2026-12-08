import React from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Trash2, AlertTriangle } from 'lucide-react';

export const DeleteUserModal: React.FC = () => {
  const { isDeleteUserModalOpen, setIsDeleteUserModalOpen, userToDelete, deleteUser } = useChat();

  if (!isDeleteUserModalOpen || !userToDelete) return null;

  const handleDelete = () => {
    deleteUser(userToDelete.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-rose-200 dark:border-rose-800/60 w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-rose-100 flex items-center justify-between bg-rose-50/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-700">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-rose-900">
                Confirm User Deletion
              </h2>
              <p className="text-xs text-rose-700/80">
                Permanent administrative de-provisioning
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsDeleteUserModalOpen(false)}
            className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6DFD3] flex items-center gap-3">
            <img 
              src={userToDelete.avatar} 
              alt={userToDelete.name} 
              className="w-10 h-10 rounded-full object-cover ring-1 ring-rose-300"
            />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#2D2A26] truncate">
                {userToDelete.name}
              </div>
              <div className="text-xs text-[#6B6358] truncate">
                {userToDelete.email} • {userToDelete.title}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              Are you sure you want to permanently delete this user? They will be removed from all group chats, and their workspace clearance will be revoked immediately.
            </span>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#E6DFD3] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsDeleteUserModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] hover:bg-[#EAE2D3] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete User</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
