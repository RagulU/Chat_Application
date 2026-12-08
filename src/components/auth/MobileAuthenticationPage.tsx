import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { QrApiError, qrAuthApi } from '../../services/api';
import {
  detectDeviceMeta,
  registerDevice,
  signChallengeWithRegisteredDevice,
} from '../../lib/webauthn-device';
import type {
  AuthSessionPayload,
  LoginChallengeInitResponse,
  QrRequestStatus,
  SecurityQuestion,
} from '../../types';
import {
  CheckCircle2,
  Clock,
  Fingerprint,
  HelpCircle,
  KeyRound,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  AuthAlertBanner,
  AuthPageShell,
  PasswordInputField,
  type AuthAlertState,
} from './QrAuthPrimitives';

interface MobileAuthenticationPageProps {
  onNavigate?: (path: string) => void;
}

type AuthView =
  | 'loading'
  | 'rejected'
  | 'unauthorized'
  | 'pendingApproval'
  | 'deviceVerify'
  | 'authMethods'
  | 'success';

export const MobileAuthenticationPage: React.FC<MobileAuthenticationPageProps> = ({
  onNavigate,
}) => {
  const challenge = new URLSearchParams(window.location.search).get('challenge') || '';
  const { completeQrLoginSession } = useChat();

  const [view, setView] = useState<AuthView>('loading');
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [unauthAlert, setUnauthAlert] = useState<AuthAlertState | null>(null);
  const [rejectedInfo, setRejectedInfo] = useState({ title: '', message: '' });

  const [initInfo, setInitInfo] = useState<LoginChallengeInitResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [verifyingDevice, setVerifyingDevice] = useState(false);

  const [deviceVerificationToken, setDeviceVerificationToken] = useState('');
  const [verifiedEmployeeId, setVerifiedEmployeeId] = useState('');
  const [securityQuestions, setSecurityQuestions] = useState<SecurityQuestion[]>([]);

  const [activeTab, setActiveTab] = useState<'password' | 'questions'>('password');
  const [loginPassword, setLoginPassword] = useState('');
  const [sqAnswers, setSqAnswers] = useState<Record<number, string>>({});
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authenticatedSession, setAuthenticatedSession] = useState<AuthSessionPayload | null>(null);

  const [unauthDeviceName, setUnauthDeviceName] = useState(
    () => detectDeviceMeta().defaultDeviceName
  );
  const [unauthPassword, setUnauthPassword] = useState('');
  const [unauthReason, setUnauthReason] = useState('Logging in from a new mobile device');
  const [sendingDeviceReq, setSendingDeviceReq] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<number | null>(null);
  const [deviceReqOutcome, setDeviceReqOutcome] = useState<{
    status: QrRequestStatus;
    reviewNotes: string;
    canRetryImmediately: boolean;
  }>({
    status: 'PENDING',
    reviewNotes: '',
    canRetryImmediately: false,
  });

  const activeCountdownRef = useRef(true);
  const autoVerifyTriggeredRef = useRef(false);
  const initInfoRef = useRef<LoginChallengeInitResponse | null>(null);

  const showRejected = useCallback((title: string, message: string) => {
    activeCountdownRef.current = false;
    setRejectedInfo({ title, message });
    setView('rejected');
  }, []);

  const performDeviceVerification = useCallback(
    async (infoArg?: LoginChallengeInitResponse | null) => {
      const targetInfo = infoArg || initInfoRef.current;
      if (!targetInfo) return;

      setAlert(null);
      setVerifyingDevice(true);
      try {
        const signedProof = await signChallengeWithRegisteredDevice(targetInfo);
        const res = await qrAuthApi.verifyDevice({
          challenge,
          ...signedProof,
        });
        setDeviceVerificationToken(res.deviceVerificationToken);
        setVerifiedEmployeeId(res.employeeId);
        const questions = res.securityQuestions || [];
        setSecurityQuestions(questions);
        const initialSq: Record<number, string> = {};
        questions.forEach((q) => {
          initialSq[q.id] = '';
        });
        setSqAnswers(initialSq);
        setView('authMethods');
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unauthorized Device! Please use your registered mobile phone.';
        if (msg.toLowerCase().includes('unauthorized device')) {
          activeCountdownRef.current = false;
          setView('unauthorized');
        } else {
          setAlert({ type: 'danger', message: msg });
        }
      } finally {
        setVerifyingDevice(false);
      }
    },
    [challenge]
  );

  const loadChallenge = useCallback(
    async (forceRetry = false) => {
      if (!challenge) {
        showRejected('Invalid QR Code', 'Missing login QR challenge parameter.');
        return;
      }

      if (forceRetry) {
        autoVerifyTriggeredRef.current = false;
      }

      setView('loading');
      setAlert(null);
      try {
        const info = await qrAuthApi.initLoginChallenge(challenge);
        initInfoRef.current = info;
        setInitInfo(info);
        activeCountdownRef.current = true;
        setView('deviceVerify');

        if (info.authType === 'ECDSA_P256' && !autoVerifyTriggeredRef.current) {
          autoVerifyTriggeredRef.current = true;
          await performDeviceVerification(info);
        }
      } catch (err) {
        showRejected(
          'QR Challenge Rejected',
          err instanceof Error ? err.message : 'Unable to validate QR login challenge.'
        );
      }
    },
    [challenge, performDeviceVerification, showRejected]
  );

  useEffect(() => {
    autoVerifyTriggeredRef.current = false;
    loadChallenge(false);
  }, [loadChallenge]);

  // 60-second challenge countdown
  useEffect(() => {
    if (!initInfo?.expiresAt || (view !== 'deviceVerify' && view !== 'authMethods')) {
      return undefined;
    }

    const expiryMs = new Date(initInfo.expiresAt).getTime();
    const tick = () => {
      if (!activeCountdownRef.current) return false;
      const sec = Math.max(0, Math.ceil((expiryMs - Date.now()) / 1000));
      setSecondsLeft(sec);
      if (sec === 0) {
        showRejected(
          'QR Challenge Expired',
          'This login QR code expired after 60 seconds. Please generate a new QR code.'
        );
        return false;
      }
      return true;
    };

    tick();
    const handle = setInterval(() => {
      if (!tick()) {
        clearInterval(handle);
      }
    }, 500);

    return () => clearInterval(handle);
  }, [initInfo, view, showRejected]);

  // Poll pending unauthorized device approval
  useEffect(() => {
    if (view !== 'pendingApproval' || !pendingRequestId || deviceReqOutcome.status !== 'PENDING') {
      return undefined;
    }

    let active = true;
    const pollHandle = setInterval(async () => {
      try {
        const st = await qrAuthApi.getUnauthorizedDeviceRequestStatus(pendingRequestId, challenge);
        if (!active) return;

        if (st.status === 'APPROVED') {
          clearInterval(pollHandle);
          const stillValid =
            initInfo && new Date(initInfo.expiresAt).getTime() - Date.now() > 3000;
          setDeviceReqOutcome({
            status: 'APPROVED',
            reviewNotes: st.reviewNotes || '',
            canRetryImmediately: Boolean(stillValid),
          });
        } else if (st.status === 'REJECTED') {
          clearInterval(pollHandle);
          setDeviceReqOutcome({
            status: 'REJECTED',
            reviewNotes: st.reviewNotes || 'Your request was rejected by the administrator.',
            canRetryImmediately: false,
          });
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 2000);

    return () => {
      active = false;
      clearInterval(pollHandle);
    };
  }, [view, pendingRequestId, deviceReqOutcome.status, challenge, initInfo]);

  const handleUnauthorizedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnauthAlert(null);
    if (!initInfo) return;

    if (!unauthPassword) {
      setUnauthAlert({
        type: 'danger',
        message: 'Please enter your account password to verify your identity.',
      });
      return;
    }

    setSendingDeviceReq(true);
    try {
      const regOptions = {
        challenge: initInfo.webauthnChallenge,
        rpId: initInfo.rpId,
        rpName: initInfo.rpName || 'NovaHomo Enterprise Chat',
        userId: initInfo.userId,
        userName: initInfo.employeeId,
        userDisplayName: initInfo.name,
      };
      const devicePayload = await registerDevice(regOptions, unauthDeviceName.trim(), 'AUTO');

      const res = await qrAuthApi.submitUnauthorizedDeviceRequest({
        challenge,
        password: unauthPassword,
        reason: unauthReason.trim(),
        device: devicePayload,
      });

      setDeviceReqOutcome({ status: 'PENDING', reviewNotes: '', canRetryImmediately: false });
      setPendingRequestId(res.requestId);
      setView('pendingApproval');
    } catch (err) {
      setUnauthAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Unable to send device request.',
      });
    } finally {
      setSendingDeviceReq(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    if (!loginPassword) {
      setAlert({ type: 'danger', message: 'Please enter your password.' });
      return;
    }
    setSubmittingAuth(true);
    try {
      const authRes = await qrAuthApi.passwordLogin({
        challenge,
        deviceVerificationToken,
        password: loginPassword,
      });
      setAuthenticatedSession(authRes);
      activeCountdownRef.current = false;
      setView('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Password verification failed.';
      setAlert({ type: 'danger', message: msg });
      if (err instanceof QrApiError && (err.code === 'QR_EXPIRED' || err.code === 'QR_ALREADY_USED')) {
        showRejected('Challenge Unavailable', msg);
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSecurityQuestionLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const answers = securityQuestions.map((q) => ({
      questionId: Number(q.id),
      answer: (sqAnswers[q.id] || '').trim(),
    }));
    if (answers.length === 0 || answers.some((a) => !a.answer)) {
      setAlert({
        type: 'danger',
        message:
          securityQuestions.length === 1
            ? 'Please answer your security question.'
            : 'Please answer all security questions.',
      });
      return;
    }

    setSubmittingAuth(true);
    try {
      const authRes = await qrAuthApi.securityQuestionLogin({
        challenge,
        deviceVerificationToken,
        answers,
      });
      setAuthenticatedSession(authRes);
      activeCountdownRef.current = false;
      setView('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Security question verification failed.';
      setAlert({ type: 'danger', message: msg });
      if (err instanceof QrApiError && (err.code === 'QR_EXPIRED' || err.code === 'QR_ALREADY_USED')) {
        showRejected('Challenge Unavailable', msg);
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const goTo = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  const handleOpenChatHere = async () => {
    if (!authenticatedSession) return;
    await completeQrLoginSession(authenticatedSession);
    goTo('/');
  };

  const isUrgent = secondsLeft <= 15;

  return (
    <AuthPageShell
      title="Mobile QR Authentication"
      subtitle="Cryptographic device verification & multi-factor login"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <AuthAlertBanner alert={alert} onClose={() => setAlert(null)} />

        {view === 'loading' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-8 text-center space-y-2">
            <Loader2 className="w-7 h-7 animate-spin text-[#226144] dark:text-emerald-400 mx-auto" />
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F]">
              Verifying QR challenge and checking device binding...
            </p>
          </div>
        )}

        {view === 'rejected' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-7 text-center space-y-3">
            <ShieldX className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto" />
            <h2 className="text-base font-bold">{rejectedInfo.title}</h2>
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F]">{rejectedInfo.message}</p>
            <button
              type="button"
              onClick={() => goTo('/employee-login')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer"
            >
              Request New Login QR
            </button>
          </div>
        )}

        {view === 'unauthorized' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div>
                <div className="font-bold">
                  Unauthorized Device! Please use your registered mobile phone.
                </div>
                <div className="text-[11px] opacity-90 mt-0.5">
                  This mobile device is not bound to{' '}
                  <strong>
                    {initInfo ? `${initInfo.name} (${initInfo.employeeId})` : 'this employee'}
                  </strong>
                  .
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xs font-extrabold text-[#2D2A26] dark:text-[#EAE6DF] flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
                <span>Request Admin Approval for This Device</span>
              </h2>
              <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F] mt-0.5">
                Verify your password to send a login approval request for this phone to the administrator.
              </p>
            </div>

            <AuthAlertBanner alert={unauthAlert} onClose={() => setUnauthAlert(null)} />

            <form onSubmit={handleUnauthorizedSubmit} className="space-y-3" noValidate>
              <div>
                <label htmlFor="unauthDevName" className="block text-xs font-bold mb-1">
                  This Device Name
                </label>
                <input
                  id="unauthDevName"
                  type="text"
                  value={unauthDeviceName}
                  onChange={(e) => setUnauthDeviceName(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                  required
                />
              </div>

              <div>
                <label htmlFor="unauthPass" className="block text-xs font-bold mb-1">
                  Account Password
                </label>
                <PasswordInputField
                  id="unauthPass"
                  value={unauthPassword}
                  onChange={setUnauthPassword}
                  placeholder="Enter your password"
                  required
                />
              </div>

              <div>
                <label htmlFor="unauthReason" className="block text-xs font-bold mb-1">
                  Reason
                </label>
                <input
                  id="unauthReason"
                  type="text"
                  maxLength={400}
                  value={unauthReason}
                  onChange={(e) => setUnauthReason(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                />
              </div>

              <button
                type="submit"
                disabled={sendingDeviceReq}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {sendingDeviceReq
                    ? 'Sending Approval Request...'
                    : 'Send Device Login Request to Admin'}
                </span>
              </button>
            </form>
          </div>
        )}

        {view === 'pendingApproval' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-7 text-center space-y-3">
            {deviceReqOutcome.status === 'PENDING' && (
              <Loader2 className="w-9 h-9 animate-spin text-amber-500 mx-auto" />
            )}
            {deviceReqOutcome.status === 'APPROVED' && (
              <CheckCircle2 className="w-10 h-10 text-[#226144] dark:text-emerald-400 mx-auto" />
            )}
            {deviceReqOutcome.status === 'REJECTED' && (
              <XCircle className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto" />
            )}

            <h2 className="text-base font-extrabold">
              {deviceReqOutcome.status === 'APPROVED'
                ? 'Device Approved by Administrator!'
                : deviceReqOutcome.status === 'REJECTED'
                ? 'Device Login Request Rejected'
                : 'Waiting for Admin Approval'}
            </h2>
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F] leading-relaxed">
              {deviceReqOutcome.status === 'APPROVED'
                ? deviceReqOutcome.canRetryImmediately
                  ? 'Your mobile device is now approved. Tap below to continue logging in.'
                  : 'Your mobile device is now approved! Please generate a new Login QR code on your computer and scan it with this phone.'
                : deviceReqOutcome.status === 'REJECTED'
                ? deviceReqOutcome.reviewNotes
                : 'Your device login request has been sent to the administrator. Once approved, you can sign in from this phone.'}
            </p>

            {deviceReqOutcome.status === 'APPROVED' && deviceReqOutcome.canRetryImmediately && (
              <button
                type="button"
                onClick={() => loadChallenge(true)}
                className="px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer"
              >
                Continue Login Now
              </button>
            )}

            {((deviceReqOutcome.status === 'APPROVED' && !deviceReqOutcome.canRetryImmediately) ||
              deviceReqOutcome.status === 'REJECTED') && (
              <button
                type="button"
                onClick={() => goTo('/employee-login')}
                className="px-4 py-2 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] text-xs font-bold cursor-pointer"
              >
                Generate New Login QR
              </button>
            )}
          </div>
        )}

        {view === 'deviceVerify' && initInfo && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold">{initInfo.name}</div>
                <div className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
                  {initInfo.employeeId} • {initInfo.designation}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono border ${
                  isUrgent
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse'
                    : 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{secondsLeft}s</span>
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-1">
              <div className="text-xs font-bold flex items-center gap-1.5 text-[#226144] dark:text-emerald-400">
                <Smartphone className="w-4 h-4" />
                <span>Step 1: Registered Device Verification</span>
              </div>
              <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F]">
                {initInfo.authType === 'ECDSA_P256'
                  ? 'Verifying cryptographic credential bound to this mobile device...'
                  : 'Tap "Verify Registered Device" to sign the challenge using your bound Passkey.'}
              </p>
            </div>

            <button
              type="button"
              disabled={verifyingDevice}
              onClick={() => performDeviceVerification(initInfo)}
              className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md shadow-[#226144]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Fingerprint className="w-4 h-4" />
              <span>{verifyingDevice ? 'Verifying Device...' : 'Verify Registered Device'}</span>
            </button>
          </div>
        )}

        {view === 'authMethods' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Registered Device Verified</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold font-mono border ${
                  isUrgent
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 animate-pulse'
                    : 'bg-[#F7F2E8] dark:bg-[#1E2521] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>{secondsLeft}s</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E]">
              <button
                type="button"
                onClick={() => setActiveTab('password')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'password'
                    ? 'bg-[#226144] text-white shadow-xs'
                    : 'text-[#5C554E] dark:text-[#9CA89F]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('questions')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'questions'
                    ? 'bg-[#226144] text-white shadow-xs'
                    : 'text-[#5C554E] dark:text-[#9CA89F]'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Security Question</span>
              </button>
            </div>

            {activeTab === 'password' ? (
              <form onSubmit={handlePasswordLogin} className="space-y-3" noValidate>
                <div>
                  <label className="block text-xs font-bold mb-1">Employee ID</label>
                  <input
                    type="text"
                    readOnly
                    value={verifiedEmployeeId}
                    className="w-full bg-[#F5EFE6] dark:bg-[#1E2521] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs font-mono opacity-80"
                  />
                </div>
                <div>
                  <label htmlFor="mobAuthPass" className="block text-xs font-bold mb-1">
                    Enter Password
                  </label>
                  <PasswordInputField
                    id="mobAuthPass"
                    value={loginPassword}
                    onChange={setLoginPassword}
                    placeholder="Enter your account password"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingAuth}
                  className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {submittingAuth ? 'Authenticating...' : 'Approve & Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSecurityQuestionLogin} className="space-y-3" noValidate>
                {securityQuestions.map((q) => (
                  <div key={q.id}>
                    <label htmlFor={`mob_sq_${q.id}`} className="block text-xs font-bold mb-1">
                      {q.questionText}
                    </label>
                    <input
                      id={`mob_sq_${q.id}`}
                      type="text"
                      autoComplete="off"
                      placeholder="Enter your answer"
                      value={sqAnswers[q.id] || ''}
                      onChange={(e) =>
                        setSqAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      required
                    />
                  </div>
                ))}
                <button
                  type="submit"
                  disabled={submittingAuth}
                  className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {submittingAuth ? 'Verifying Answer...' : 'Verify Answer & Sign In'}
                </button>
              </form>
            )}
          </div>
        )}

        {view === 'success' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-7 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-[#226144] dark:text-emerald-400 mx-auto" />
            <h2 className="text-base font-extrabold">Login Approved!</h2>
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F] leading-relaxed">
              Authentication complete. Your NovaHomo Chat workspace is opening on your computer.
            </p>
            {authenticatedSession && (
              <button
                type="button"
                onClick={handleOpenChatHere}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#CFE4D7] dark:border-[#2C523D] bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 text-xs font-bold hover:bg-[#DCECE1] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Open Chat Workspace on This Mobile Too</span>
              </button>
            )}
          </div>
        )}
      </div>
    </AuthPageShell>
  );
};
