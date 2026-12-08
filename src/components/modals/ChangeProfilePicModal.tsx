import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../../context/ChatContext';
import { X, Camera, Upload, Link, Check, Image as ImageIcon } from 'lucide-react';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80'
];

export const ChangeProfilePicModal: React.FC = () => {
  const { 
    isChangeProfilePicOpen, 
    setIsChangeProfilePicOpen, 
    userForProfilePic, 
    currentUser, 
    updateProfilePicture 
  } = useChat();

  const activeUser = userForProfilePic || currentUser;
  const [selectedAvatar, setSelectedAvatar] = useState<string>('');
  const [customUrl, setCustomUrl] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeUser) {
      setSelectedAvatar(activeUser.avatar || PRESET_AVATARS[0]);
      setCustomUrl('');
      setUploadError('');
    }
  }, [activeUser, isChangeProfilePicOpen]);

  if (!isChangeProfilePicOpen || !activeUser) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    // Limit avatar file size to 10MB
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image file size must be under 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const result = uploadEvent.target?.result as string;
      if (result) {
        setSelectedAvatar(result);
      }
    };
    reader.onerror = () => {
      setUploadError('Failed to read image file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyUrl = () => {
    if (customUrl.trim()) {
      setSelectedAvatar(customUrl.trim());
      setCustomUrl('');
    }
  };

  const handleSave = () => {
    if (selectedAvatar) {
      updateProfilePicture(selectedAvatar, activeUser.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/40 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF] flex flex-col max-h-[92dvh]">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] border border-[#CFE4D7] flex items-center justify-center text-[#226144]">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D2A26]">
                Change Profile Picture
              </h2>
              <p className="text-xs text-[#5C554E]">
                Personalize avatar for {activeUser.name} (@{activeUser.username || activeUser.email.split('@')[0]})
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsChangeProfilePicOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] hover:text-[#2D2A26] hover:bg-[#EAE2D3] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          
          {/* Avatar Preview Section */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-white border border-[#E6DFD3]">
            <div className="relative group shrink-0">
              <img 
                src={selectedAvatar} 
                alt="Avatar Preview" 
                className="w-20 h-20 rounded-full object-cover ring-3 ring-[#226144]/30 shadow-md"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white cursor-pointer"
                title="Upload Photo"
              >
                <Camera className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 text-center sm:text-left min-w-0">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="font-bold text-sm text-[#2D2A26]">{activeUser.name}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border uppercase bg-[#EAF3ED] text-[#226144] border-[#CFE4D7]">
                  {activeUser.role}
                </span>
              </div>
              <p className="text-xs text-[#5C554E] mt-0.5">{activeUser.title || activeUser.department}</p>
              <div className="mt-2.5 flex items-center justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#226144] text-white hover:bg-[#1B4D36] text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Local File</span>
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </div>
          </div>

          {uploadError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {uploadError}
            </div>
          )}

          {/* Preset Corporate Headshots */}
          <div>
            <label className="block text-xs font-bold text-[#5C554E] mb-2 uppercase tracking-wider">
              Choose from Corporate Avatars
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {PRESET_AVATARS.map((url, index) => {
                const isSelected = selectedAvatar === url;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedAvatar(url)}
                    className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all cursor-pointer group ${
                      isSelected 
                        ? 'border-[#226144] ring-2 ring-[#226144]/30 scale-102 shadow-xs' 
                        : 'border-[#E6DFD3] hover:border-[#226144]/60'
                    }`}
                  >
                    <img 
                      src={url} 
                      alt={`Avatar option ${index + 1}`} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 bg-[#226144]/30 flex items-center justify-center">
                        <div className="w-5 h-5 rounded-full bg-[#226144] text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Web Image URL Option */}
          <div>
            <label className="block text-xs font-bold text-[#5C554E] mb-1.5 uppercase tracking-wider">
              Or Use Web Image URL
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link className="w-3.5 h-3.5 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyUrl();
                    }
                  }}
                  className="w-full bg-white text-[#2D2A26] text-xs rounded-xl pl-9 pr-3 py-2 border border-[#E6DFD3] focus:border-[#226144] focus:outline-none placeholder:text-[#9C9487]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyUrl}
                disabled={!customUrl.trim()}
                className="px-3.5 py-2 bg-[#F7F2E8] text-[#226144] border border-[#E6DFD3] hover:bg-[#EAF3ED] font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Preview URL
              </button>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-[#E6DFD3] bg-[#F7F2E8] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setIsChangeProfilePicOpen(false)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#5C554E] hover:bg-[#EAE2D3] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-[#226144] text-white hover:bg-[#1B4D36] transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Save Profile Picture</span>
          </button>
        </div>

      </div>
    </div>
  );
};
