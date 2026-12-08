import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Moon,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export type AlertVariant = 'danger' | 'success' | 'warning' | 'info';

export interface AuthAlertState {
  type: AlertVariant;
  message: string;
}

export const AuthAlertBanner: React.FC<{
  alert: AuthAlertState | null;
  onClose?: () => void;
}> = ({ alert, onClose }) => {
  if (!alert) return null;

  const styles: Record<AlertVariant, string> = {
    danger:
      'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200',
    success:
      'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D] text-[#226144] dark:text-emerald-200',
    warning:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200',
    info:
      'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/60 text-sky-900 dark:text-sky-200',
  };

  const Icon =
    alert.type === 'success'
      ? CheckCircle2
      : alert.type === 'warning'
      ? ShieldAlert
      : alert.type === 'info'
      ? Info
      : AlertCircle;

  return (
    <div
      role="alert"
      className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2.5 ${styles[alert.type]}`}
    >
      <div className="flex items-start gap-2 min-w-0">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <span className="leading-relaxed break-words">{alert.message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 shrink-0 cursor-pointer"
          aria-label="Dismiss message"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const AuthPageShell: React.FC<{
  title: string;
  subtitle: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, maxWidthClass = 'max-w-lg', children }) => {
  const { theme, toggleTheme } = useChat();

  return (
    <div className="min-h-[100dvh] w-full flex flex-col justify-start sm:justify-center items-center px-3 sm:px-4 pt-14 pb-6 sm:py-8 bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] relative overflow-x-hidden font-sans transition-colors">
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#FCFAF6]/95 dark:bg-[#181D1A]/95 backdrop-blur-xs border border-[#E6DFD3] dark:border-[#2B332E] text-xs font-bold text-[#5C554E] dark:text-[#EAE6DF] hover:text-[#226144] dark:hover:text-emerald-400 shadow-sm transition-colors cursor-pointer"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        aria-label="Toggle Light/Dark Mode"
      >
        {theme === 'dark' ? (
          <>
            <Sun className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Light Mode</span>
          </>
        ) : (
          <>
            <Moon className="w-4 h-4" />
            <span className="hidden sm:inline">Dark Mode</span>
          </>
        )}
      </button>

      <div className="absolute top-10 left-10 w-96 h-96 bg-[#226144]/5 dark:bg-[#226144]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-600/5 dark:bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className={`relative z-10 w-full ${maxWidthClass}`}>
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] shadow-md p-1 ring-2 ring-[#226144]/20 overflow-hidden mb-3">
            <img src="/company-logo.jpg" alt="NovaHomo Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#2D2A26] dark:text-[#EAE6DF] tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-[#6B6358] dark:text-[#9CA89F] mt-1">{subtitle}</p>
        </div>

        {children}

        <p className="text-center text-[11px] text-[#8C8375] dark:text-[#7E8A82] mt-5 font-mono">
          NovaHomo Enterprise Security • Cryptographic Device Binding &amp; QR Auth
        </p>
      </div>
    </div>
  );
};

export const PasswordInputField: React.FC<{
  id?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
}> = ({ id, value, onChange, placeholder = 'Enter password', required = false, autoComplete }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <KeyRound className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-10 py-2.5 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144] focus:bg-white dark:focus:bg-[#151B17] font-mono transition-all"
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#857D73] hover:text-[#2D2A26] dark:hover:text-white focus:outline-none cursor-pointer p-0.5"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
};

export const PasswordRulesChecklist: React.FC<{
  checks: Array<{ id: string; label: string; valid: boolean }>;
}> = ({ checks }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-3 rounded-xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] text-[11px]">
    {checks.map((rule) => (
      <div
        key={rule.id}
        className={`flex items-center gap-1.5 font-medium ${
          rule.valid
            ? 'text-[#226144] dark:text-emerald-400'
            : 'text-[#736B5E] dark:text-[#9CA89F]'
        }`}
      >
        {rule.valid ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#226144] dark:text-emerald-400" />
        ) : (
          <Circle className="w-3.5 h-3.5 shrink-0 opacity-50" />
        )}
        <span>{rule.label}</span>
      </div>
    ))}
  </div>
);

export const QrCodeDisplayCard: React.FC<{
  qrImage: string;
  targetUrl: string;
  caption?: string;
  countdownLabel: string;
  urgent?: boolean;
  statusBadge?: React.ReactNode;
  openLinkLabel: string;
  onCopyUrl: () => void;
  onOpenUrl?: (url: string) => void;
}> = ({
  qrImage,
  targetUrl,
  caption,
  countdownLabel,
  urgent = false,
  statusBadge,
  openLinkLabel,
  onCopyUrl,
  onOpenUrl,
}) => (
  <div className="p-4 rounded-2xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] text-center space-y-3">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      {statusBadge}
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono border ${
          urgent
            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse'
            : 'bg-[#FCFAF6] dark:bg-[#161B18] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
        }`}
      >
        <Clock className="w-3 h-3" />
        <span>{countdownLabel}</span>
      </span>
    </div>

    <div className="inline-flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-2xl bg-white border border-[#E6DFD3] shadow-sm max-w-full">
      <img src={qrImage} alt="Authentication QR Code" className="w-40 h-40 sm:w-48 sm:h-48 object-contain rounded-lg" />
      {caption && (
        <span className="text-[11px] font-semibold text-[#5C554E] mt-2 max-w-[220px] sm:max-w-[240px] break-words">
          {caption}
        </span>
      )}
    </div>

    <div className="text-[10px] font-mono text-[#736B5E] dark:text-[#9CA89F] break-all bg-[#FCFAF6] dark:bg-[#111613] p-2 rounded-lg border border-[#E6DFD3] dark:border-[#2B332E]">
      {targetUrl}
    </div>

    <div className="flex items-center justify-center gap-2 flex-wrap">
      {onOpenUrl ? (
        <button
          type="button"
          onClick={() => onOpenUrl(targetUrl)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{openLinkLabel}</span>
        </button>
      ) : (
        <a
          href={targetUrl}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{openLinkLabel}</span>
        </a>
      )}
      <button
        type="button"
        onClick={onCopyUrl}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FCFAF6] dark:bg-[#161B18] hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] border border-[#DFD6C7] dark:border-[#2B332E] text-[#2D2A26] dark:text-[#EAE6DF] text-xs font-bold transition-colors cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5" />
        <span>Copy URL</span>
      </button>
    </div>
  </div>
);
