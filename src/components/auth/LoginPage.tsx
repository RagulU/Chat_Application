import React, { useEffect, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { qrAuthApi } from '../../services/api';
import { DEPARTMENTS } from '../../utils/chatHelpers';
import type {
  GenerateLoginQrResponse,
  GenerateRegistrationQrResponse,
  LoginChallengeStatusResponse,
} from '../../types';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  GraduationCap,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Smartphone,
  User,
  UserPlus,
  Wifi,
} from 'lucide-react';
import {
  AuthAlertBanner,
  AuthPageShell,
  PasswordInputField,
  QrCodeDisplayCard,
  type AuthAlertState,
} from './QrAuthPrimitives';

export type LoginPageTab = 'qr-login' | 'credentials' | 'qr-register';

interface LoginPageProps {
  initialTab?: LoginPageTab;
  onNavigate?: (path: string) => void;
}

const LOGIN_STATUS_STYLES: Record<
  LoginChallengeStatusResponse['status'] | 'WAITING',
  { className: string; text: string }
> = {
  WAITING: {
    className:
      'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]',
    text: 'Waiting for mobile scan',
  },
  WAITING_FOR_DEVICE: {
    className:
      'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]',
    text: 'Waiting for mobile scan',
  },
  DEVICE_VERIFIED: {
    className:
      'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    text: 'Device Verified — Awaiting Credentials',
  },
  COMPLETED: {
    className:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    text: 'Authenticated — Entering Workspace...',
  },
  EXPIRED: {
    className:
      'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    text: 'QR Expired',
  },
};

export const LoginPage: React.FC<LoginPageProps> = ({
  initialTab = 'qr-login',
  onNavigate,
}) => {
  const { login, completeQrLoginSession } = useChat();

  const [activeTab, setActiveTab] = useState<LoginPageTab>(initialTab);
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [wifiAccessUrl, setWifiAccessUrl] = useState('Detecting Wi-Fi IP...');

  // Tab 1: QR Login state
  const [qrIdentifier, setQrIdentifier] = useState('');
  const [generatingLoginQr, setGeneratingLoginQr] = useState(false);
  const [loginChallenge, setLoginChallenge] = useState<GenerateLoginQrResponse | null>(null);
  const [loginSecondsLeft, setLoginSecondsLeft] = useState(60);
  const [loginState, setLoginState] =
    useState<LoginChallengeStatusResponse['status'] | 'WAITING'>('WAITING');

  // Tab 2: Credential Login state
  const [credIdentifier, setCredIdentifier] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [submittingCreds, setSubmittingCreds] = useState(false);

  // Tab 3: QR Registration state
  const [regForm, setRegForm] = useState({
    employeeId: '',
    name: '',
    email: '',
    designation: '',
    department: DEPARTMENTS[0] as string,
    role: 'employee' as 'employee' | 'intern',
  });
  const [generatingRegQr, setGeneratingRegQr] = useState(false);
  const [regQrData, setRegQrData] = useState<GenerateRegistrationQrResponse | null>(null);
  const [regSecondsLeft, setRegSecondsLeft] = useState(0);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    qrAuthApi
      .getNetworkInfo()
      .then((info) => {
        if (active) {
          setWifiAccessUrl(info.qrBaseUrl || window.location.origin);
        }
      })
      .catch(() => {
        if (active) {
          setWifiAccessUrl(window.location.origin);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Poll 60s Login QR challenge
  useEffect(() => {
    if (!loginChallenge) return undefined;

    let active = true;
    const expiryMs = new Date(loginChallenge.expiresAt).getTime();

    const tick = () => {
      const diffSec = Math.max(0, Math.ceil((expiryMs - Date.now()) / 1000));
      setLoginSecondsLeft(diffSec);
      if (diffSec === 0) {
        setLoginState('EXPIRED');
        setAlert({
          type: 'warning',
          message: 'Login QR code expired after 60 seconds. Generate a new QR code to continue.',
        });
        return false;
      }
      return true;
    };

    tick();
    const timerHandle = setInterval(() => {
      if (!tick()) {
        clearInterval(timerHandle);
        clearInterval(pollHandle);
      }
    }, 500);

    const pollHandle = setInterval(async () => {
      try {
        const st = await qrAuthApi.getLoginChallengeStatus(loginChallenge.sessionId);
        if (!active) return;

        if (st.status === 'DEVICE_VERIFIED') {
          setLoginState('DEVICE_VERIFIED');
        } else if (st.status === 'COMPLETED') {
          clearInterval(timerHandle);
          clearInterval(pollHandle);
          setLoginState('COMPLETED');
          setAlert({
            type: 'success',
            message: 'Mobile authentication confirmed! Opening NovaHomo workspace...',
          });
          const authSession = await qrAuthApi.claimLoginSession(loginChallenge.sessionId);
          if (!active) return;
          await completeQrLoginSession(authSession);
          if (onNavigate) onNavigate('/');
        } else if (st.status === 'EXPIRED') {
          clearInterval(timerHandle);
          clearInterval(pollHandle);
          setLoginState('EXPIRED');
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 1000);

    return () => {
      active = false;
      clearInterval(timerHandle);
      clearInterval(pollHandle);
    };
  }, [loginChallenge, completeQrLoginSession, onNavigate]);

  // Countdown for 15-min Registration QR
  useEffect(() => {
    if (!regQrData?.expiresAt) return undefined;
    const expiryMs = new Date(regQrData.expiresAt).getTime();

    const tick = () => {
      const diffSec = Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
      setRegSecondsLeft(diffSec);
      if (diffSec === 0) {
        setAlert({
          type: 'warning',
          message: 'Registration QR expired. Please generate a new QR code.',
        });
      }
      return diffSec;
    };

    tick();
    const handle = setInterval(() => {
      if (tick() === 0) {
        clearInterval(handle);
      }
    }, 1000);

    return () => clearInterval(handle);
  }, [regQrData]);

  const handleSwitchTab = (tab: LoginPageTab) => {
    setActiveTab(tab);
    setAlert(null);
  };

  const handleGenerateLoginQr = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const trimmed = qrIdentifier.trim();
    if (!trimmed) {
      setAlert({ type: 'danger', message: 'Please enter your Employee ID, Username, or Corporate Email.' });
      return;
    }

    setGeneratingLoginQr(true);
    try {
      const data = await qrAuthApi.generateLoginQr(trimmed);
      setLoginState('WAITING');
      setLoginChallenge(data);
    } catch (err) {
      setLoginChallenge(null);
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Unable to generate login QR code.',
      });
    } finally {
      setGeneratingLoginQr(false);
    }
  };

  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    if (!credIdentifier.trim()) {
      setAlert({ type: 'danger', message: 'Please provide your corporate username or email.' });
      return;
    }
    if (!credPassword) {
      setAlert({ type: 'danger', message: 'Please enter your password.' });
      return;
    }

    setSubmittingCreds(true);
    const result = await login(credIdentifier, credPassword);
    setSubmittingCreds(false);
    if (!result.success && result.error) {
      setAlert({ type: 'danger', message: result.error });
    } else if (result.success && onNavigate) {
      onNavigate('/');
    }
  };

  const handleGenerateRegistrationQr = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const payload = {
      employeeId: regForm.employeeId.trim(),
      name: regForm.name.trim(),
      email: regForm.email.trim(),
      designation: regForm.designation.trim(),
      department: regForm.department.trim(),
      role: regForm.role,
    };

    if (!payload.employeeId || !payload.name || !payload.email || !payload.designation) {
      setAlert({ type: 'danger', message: 'Please complete all employee registration fields.' });
      return;
    }

    setGeneratingRegQr(true);
    try {
      const data = await qrAuthApi.generateRegistrationQr(payload);
      setRegQrData(data);
      setAlert({
        type: 'success',
        message:
          'Registration QR generated! Scan it on your mobile phone to set your password, choose a security question, and bind your device.',
      });
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Unable to generate registration QR.',
      });
    } finally {
      setGeneratingRegQr(false);
    }
  };

  const handleCopyUrl = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setAlert({ type: 'info', message: `${label} copied to clipboard.` });
    } catch {
      setAlert({ type: 'warning', message: 'Clipboard access denied. Open the link directly instead.' });
    }
  };

  const openQrLinkInBrowser = (targetUrl: string) => {
    try {
      const parsed = new URL(targetUrl);
      const localPath = `${parsed.pathname}${parsed.search}`;
      if (onNavigate) {
        onNavigate(localPath);
      } else {
        window.location.href = localPath;
      }
    } catch {
      window.location.href = targetUrl;
    }
  };

  const loginBadge = LOGIN_STATUS_STYLES[loginState] || LOGIN_STATUS_STYLES.WAITING;
  const regMins = String(Math.floor(regSecondsLeft / 60)).padStart(2, '0');
  const regSecs = String(regSecondsLeft % 60).padStart(2, '0');

  return (
    <AuthPageShell
      title="NovaHomo Internal Chat"
      subtitle="Enterprise RBAC Workspace • QR Device-Bound Authentication"
      maxWidthClass={activeTab === 'qr-register' && regQrData ? 'max-w-3xl' : 'max-w-lg'}
    >
      {/* Wi-Fi Mobile Access Banner */}
      {/*<div className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-[#F4EFE6] dark:bg-[#181D1A] border border-[#DFCBB5] dark:border-[#2B332E] text-[11px] text-[#524436] dark:text-[#C8C3BA] flex items-center justify-between gap-2 shadow-2xs flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <Wifi className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400 shrink-0" />
          <span className="font-semibold">Same Wi-Fi QR Access:</span>
          <span className="font-mono text-[#226144] dark:text-emerald-300 truncate">{wifiAccessUrl}</span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] font-bold">
          FIDO2 / ECDSA
        </span>
      </div> */}

      {/* Main Card */}
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl overflow-hidden">
        {/* 3-Tab Auth Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 sm:gap-1.5 p-1.5 sm:p-2 bg-[#F5EFE6] dark:bg-[#1E2521] border-b border-[#E6DFD3] dark:border-[#2B332E]">
          <button
            type="button"
            onClick={() => handleSwitchTab('qr-login')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'qr-login'
                ? 'bg-[#226144] text-white shadow-xs'
                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144] dark:hover:text-emerald-300 hover:bg-[#EAE2D3]/60 dark:hover:bg-[#262F2A]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            <span>QR Login</span>
          </button>

    

          <button
            type="button"
            onClick={() => handleSwitchTab('qr-register')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'qr-register'
                ? 'bg-[#226144] text-white shadow-xs'
                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144] dark:hover:text-emerald-300 hover:bg-[#EAE2D3]/60 dark:hover:bg-[#262F2A]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            <span>QR Register</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTab('credentials')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'credentials'
                ? 'bg-[#226144] text-white shadow-xs'
                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144] dark:hover:text-emerald-300 hover:bg-[#EAE2D3]/60 dark:hover:bg-[#262F2A]'
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Admin Login</span>
          </button>
        </div>

        <div className="p-4 sm:p-7 space-y-4">
          <AuthAlertBanner alert={alert} onClose={() => setAlert(null)} />

          {/* TAB 1: EMPLOYEE QR LOGIN */}
          {activeTab === 'qr-login' && (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4EFE6] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] text-xs">
                <Smartphone className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#226144] dark:text-emerald-400 font-bold">
                    Device-Bound QR Sign-In
                  </strong>
                  <p className="text-[11px] text-[#6B5C4D] dark:text-[#9CA89F] mt-0.5 leading-relaxed">
                    Generate a 60-second single-use QR code, scan from your registered mobile phone, and confirm via Password or Security Question.
                  </p>
                </div>
              </div>

              <form onSubmit={handleGenerateLoginQr} className="space-y-3" noValidate>
                <div>
                  <label htmlFor="qrLoginIdentifier" className="block text-xs font-bold mb-1.5">
                    Employee ID, Username, or Corporate Email <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="qrLoginIdentifier"
                      type="text"
                      required
                      placeholder="e.g. EMP1001 or name@company.com"
                      value={qrIdentifier}
                      onChange={(e) => setQrIdentifier(e.target.value)}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144] focus:bg-white dark:focus:bg-[#151B17] font-mono transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={generatingLoginQr}
                  className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md shadow-[#226144]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {generatingLoginQr
                      ? 'Checking Account & Generating QR...'
                      : 'Generate Login QR Code'}
                  </span>
                </button>
              </form>

              {loginChallenge && (
                <QrCodeDisplayCard
                  qrImage={loginChallenge.qrCodeImage}
                  targetUrl={loginChallenge.loginUrl}
                  countdownLabel={`${loginSecondsLeft}s`}
                  urgent={loginSecondsLeft <= 15}
                  statusBadge={
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${loginBadge.className}`}
                    >
                      {loginBadge.text}
                    </span>
                  }
                  openLinkLabel="Open Mobile Auth Page"
                  onCopyUrl={() => handleCopyUrl(loginChallenge.loginUrl, 'Login challenge URL')}
                  onOpenUrl={openQrLinkInBrowser}
                />
              )}
            </div>
          )}

          {/* TAB 2: CREDENTIAL / ADMIN LOGIN */}
          {activeTab === 'credentials' && (
            <form onSubmit={handleCredentialLogin} className="space-y-4">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4EFE6] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] text-xs">
                <ShieldCheck className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[#226144] dark:text-emerald-400 font-bold">
                    Administrator &amp; Direct Credential Login
                  </strong>
                  <p className="text-[11px] text-[#6B5C4D] dark:text-[#9CA89F] mt-0.5 leading-relaxed">
                    Sign in with your administrator or provisioned credentials. Device-bound QR employees should use the <strong>QR Login</strong> tab.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="credIdentifier" className="block text-xs font-bold mb-1.5">
                  Username or Corporate Email <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="credIdentifier"
                    type="text"
                    required
                    placeholder="Enter your Username or Email"
                    value={credIdentifier}
                    onChange={(e) => setCredIdentifier(e.target.value)}
                    className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2.5 text-xs text-[#2D2A26] dark:text-[#EAE6DF] placeholder-[#857D73] focus:outline-none focus:border-[#226144] focus:bg-white dark:focus:bg-[#151B17] font-mono transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="credPassword" className="block text-xs font-bold mb-1.5">
                  Password <span className="text-rose-600">*</span>
                </label>
                <PasswordInputField
                  id="credPassword"
                  value={credPassword}
                  onChange={setCredPassword}
                  placeholder="Enter your password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submittingCreds}
                className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md shadow-[#226144]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submittingCreds ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>Sign In to Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 3: EMPLOYEE QR REGISTRATION */}
          {activeTab === 'qr-register' && (
            <div className={regQrData ? 'grid grid-cols-1 md:grid-cols-2 gap-5 items-start' : 'space-y-4'}>
              <form onSubmit={handleGenerateRegistrationQr} className="space-y-3" noValidate>
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4EFE6] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] text-xs">
                  <BadgeCheck className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#226144] dark:text-emerald-400 font-bold">
                      One-Time QR Onboarding
                    </strong>
                    <p className="text-[11px] text-[#6B5C4D] dark:text-[#9CA89F] mt-0.5 leading-relaxed">
                      Generate your registration QR code, scan on your mobile phone to bind your device, and await Admin approval.
                    </p>
                  </div>
                </div>

                {/* Role Track */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRegForm((p) => ({ ...p, role: 'employee' }))}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      regForm.role === 'employee'
                        ? 'border-[#226144] bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                        : 'border-[#DFD6C7] dark:border-[#2E3732] bg-[#FAF7F2] dark:bg-[#111613] text-[#6B6358] dark:text-[#9CA89F]'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Employee</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegForm((p) => ({ ...p, role: 'intern' }))}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      regForm.role === 'intern'
                        ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                        : 'border-[#DFD6C7] dark:border-[#2E3732] bg-[#FAF7F2] dark:bg-[#111613] text-[#6B6358] dark:text-[#9CA89F]'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Intern</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="regEmployeeId" className="block text-xs font-bold mb-1">
                      Employee ID <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="regEmployeeId"
                      type="text"
                      required
                      placeholder="e.g. EMP1001"
                      value={regForm.employeeId}
                      onChange={(e) => setRegForm((p) => ({ ...p, employeeId: e.target.value }))}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#226144]"
                    />
                  </div>
                  <div>
                    <label htmlFor="regName" className="block text-xs font-bold mb-1">
                      Full Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="regName"
                      type="text"
                      required
                      placeholder="Full legal name"
                      value={regForm.name}
                      onChange={(e) => setRegForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="regEmail" className="block text-xs font-bold mb-1">
                    Corporate Email <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="regEmail"
                      type="email"
                      required
                      placeholder="name@company.com"
                      value={regForm.email}
                      onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs font-mono focus:outline-none focus:border-[#226144]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="regDesignation" className="block text-xs font-bold mb-1">
                      Designation <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="regDesignation"
                      type="text"
                      required
                      placeholder="e.g. Software Engineer"
                      value={regForm.designation}
                      onChange={(e) => setRegForm((p) => ({ ...p, designation: e.target.value }))}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                    />
                  </div>
                  <div>
                    <label htmlFor="regDepartment" className="block text-xs font-bold mb-1">
                      Department
                    </label>
                    <div className="relative">
                      <Building2 className="w-3.5 h-3.5 text-[#857D73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="regDepartment"
                        value={regForm.department}
                        onChange={(e) => setRegForm((p) => ({ ...p, department: e.target.value }))}
                        className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={generatingRegQr}
                  className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md shadow-[#226144]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {generatingRegQr
                      ? 'Validating & Generating QR...'
                      : 'Generate Registration QR Code'}
                  </span>
                </button>
              </form>

              {regQrData && (
                <QrCodeDisplayCard
                  qrImage={regQrData.qrCodeImage}
                  targetUrl={regQrData.registrationUrl}
                  caption={`${regQrData.name} (${regQrData.employeeId}) — ${regQrData.designation}`}
                  countdownLabel={`${regMins}:${regSecs}`}
                  urgent={regSecondsLeft <= 60}
                  statusBadge={
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                      One-Time QR Ready
                    </span>
                  }
                  openLinkLabel="Open Mobile Registration Page"
                  onCopyUrl={() => handleCopyUrl(regQrData.registrationUrl, 'Registration URL')}
                  onOpenUrl={openQrLinkInBrowser}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </AuthPageShell>
  );
};
