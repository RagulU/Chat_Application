import React, { useState, useRef } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  X,
  Palette,
  Sun,
  Moon,
  Upload,
  Check,
  RotateCcw,
  Image as ImageIcon,
  Link as LinkIcon,
} from 'lucide-react';
import type { ChatBackgroundConfig } from '../../types';

const LIGHT_PRESETS: Array<{ label: string; color: string }> = [
  { label: 'Warm Cream', color: '#FAF7F2' },
  { label: 'Classic Chat Beige', color: '#EFEAE2' },
  { label: 'Soft Sage Mint', color: '#EBF4EE' },
  { label: 'Sky Mist Blue', color: '#ECF3FA' },
  { label: 'Warm Sand', color: '#F5EFE0' },
  { label: 'Soft Lavender', color: '#F3F0FA' },
];

const DARK_PRESETS: Array<{ label: string; color: string }> = [
  { label: 'Midnight WhatsApp', color: '#0B141A' },
  { label: 'Deep Forest', color: '#0D1B14' },
  { label: 'Charcoal Slate', color: '#14181B' },
  { label: 'Obsidian Navy', color: '#0F172A' },
  { label: 'Rich Espresso', color: '#1C1917' },
  { label: 'Midnight Plum', color: '#1A1325' },
];

export const ChatBackgroundModal: React.FC = () => {
  const {
    isChatBackgroundOpen,
    setIsChatBackgroundOpen,
    chatBackground,
    updateChatBackground,
    uploadChatBackgroundPhoto,
  } = useChat();

  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isChatBackgroundOpen) return null;

  const selectColor = (label: string, color: string, isDark: boolean) => {
    setError('');
    const cfg: ChatBackgroundConfig = {
      mode: 'color',
      value: color,
      label,
      isDark,
    };
    updateChatBackground(cfg);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    const res = await uploadChatBackgroundPhoto(file);
    setUploading(false);

    if (!res.success || !res.url) {
      setError(res.error || 'Could not upload photo.');
      return;
    }

    await updateChatBackground({
      mode: 'photo',
      value: res.url,
      label: file.name,
      isDark: true,
      overlayOpacity: chatBackground.overlayOpacity ?? 0.35,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApplyUrl = async () => {
    if (!photoUrlInput.trim()) return;
    setError('');
    await updateChatBackground({
      mode: 'photo',
      value: photoUrlInput.trim(),
      label: 'Custom Web Wallpaper',
      isDark: true,
      overlayOpacity: chatBackground.overlayOpacity ?? 0.35,
    });
    setPhotoUrlInput('');
  };

  const handleOverlayChange = (val: number) => {
    if (chatBackground.mode !== 'photo') return;
    updateChatBackground({
      ...chatBackground,
      overlayOpacity: val,
    });
  };

  const handleReset = () => {
    setError('');
    updateChatBackground({ mode: 'default', value: '', overlayOpacity: 0.35 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF] flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] flex items-center justify-center text-[#226144] dark:text-emerald-400">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Chat Background & Wallpaper</h2>
              <p className="text-xs text-[#5C554E] dark:text-[#9CA89F]">
                Choose light/dark default colors or upload your own photo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsChatBackgroundOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200 text-xs">
              {error}
            </div>
          )}

          {/* Light Default Colors */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C554E] dark:text-[#9CA89F] mb-2.5">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span>Light Default Background Colors</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {LIGHT_PRESETS.map((preset) => {
                const isSelected =
                  chatBackground.mode === 'color' && chatBackground.value === preset.color;
                return (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => selectColor(preset.label, preset.color, false)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#226144] ring-2 ring-[#226144]/30 bg-[#EAF3ED]/60 dark:bg-[#1F3A2B]/60'
                        : 'border-[#E6DFD3] dark:border-[#2B332E] hover:border-[#226144]/60 bg-white dark:bg-[#121614]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg border border-black/15 shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#226144] stroke-[3]" />}
                    </span>
                    <span className="text-[11px] font-semibold truncate text-[#2D2A26] dark:text-[#EAE6DF]">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dark Default Colors */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C554E] dark:text-[#9CA89F] mb-2.5">
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              <span>Dark Default Background Colors</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {DARK_PRESETS.map((preset) => {
                const isSelected =
                  chatBackground.mode === 'color' && chatBackground.value === preset.color;
                return (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => selectColor(preset.label, preset.color, true)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#226144] ring-2 ring-[#226144]/30 bg-[#EAF3ED]/60 dark:bg-[#1F3A2B]/60'
                        : 'border-[#E6DFD3] dark:border-[#2B332E] hover:border-[#226144]/60 bg-white dark:bg-[#121614]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-lg border border-white/20 shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />}
                    </span>
                    <span className="text-[11px] font-semibold truncate text-[#2D2A26] dark:text-[#EAE6DF]">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom User Photo Background */}
          <div className="p-4 rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E8]/70 dark:bg-[#121614] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2D2A26] dark:text-[#EAE6DF]">
                <ImageIcon className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                <span>Custom Photo Background</span>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 rounded-lg bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            {chatBackground.mode === 'photo' && chatBackground.value && (
              <div className="space-y-2">
                <div className="relative h-28 w-full rounded-xl overflow-hidden border border-[#DFD6C7] dark:border-[#2E3732]">
                  <img
                    src={chatBackground.value}
                    alt="Current chat background"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-black pointer-events-none"
                    style={{ opacity: chatBackground.overlayOpacity ?? 0.35 }}
                  />
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-white text-[10px] font-semibold">
                    Active Photo: {chatBackground.label || 'Custom Photo'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[11px] font-semibold text-[#5C554E] dark:text-[#9CA89F] shrink-0">
                    Dim Overlay:
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="0.75"
                    step="0.05"
                    value={chatBackground.overlayOpacity ?? 0.35}
                    onChange={(e) => handleOverlayChange(parseFloat(e.target.value))}
                    className="flex-1 accent-[#226144]"
                  />
                  <span className="text-[11px] font-mono w-9 text-right">
                    {Math.round((chatBackground.overlayOpacity ?? 0.35) * 100)}%
                  </span>
                </div>
              </div>
            )}

            {/* Photo URL fallback */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="w-3.5 h-3.5 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  placeholder="Or paste an image URL..."
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyUrl();
                    }
                  }}
                  className="w-full bg-white dark:bg-[#181D1A] text-xs rounded-xl pl-9 pr-3 py-2 border border-[#E6DFD3] dark:border-[#2B332E] focus:border-[#226144] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyUrl}
                disabled={!photoUrlInput.trim()}
                className="px-3 py-2 rounded-xl bg-[#EAE2D3] dark:bg-[#2B332E] hover:bg-[#DFD5C3] dark:hover:bg-[#354039] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E8] dark:bg-[#1E2521] flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#5C554E] dark:text-[#9CA89F] hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>

          <button
            type="button"
            onClick={() => setIsChatBackgroundOpen(false)}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-[#226144] hover:bg-[#1B4D36] text-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
