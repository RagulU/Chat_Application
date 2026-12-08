import React, { useEffect, useState } from 'react';
import { qrAuthApi } from '../../services/api';
import { evaluatePasswordRules } from '../../lib/passwordRules';
import {
  detectDeviceMeta,
  isLanP256Available,
  isSecureCryptoAvailable,
  registerDevice,
} from '../../lib/webauthn-device';
import type {
  DeviceRebindVerifyResponse,
  DeviceRegistrationPayload,
  VerifyRegistrationTokenResponse,
} from '../../types';
import {
  ArrowLeft,
  CheckCircle2,
  Fingerprint,
  HelpCircle,
  KeyRound,
  Loader2,
  ShieldCheck,
  Smartphone,
  XOctagon,
} from 'lucide-react';
import {
  AuthAlertBanner,
  AuthPageShell,
  PasswordInputField,
  PasswordRulesChecklist,
  type AuthAlertState,
} from './QrAuthPrimitives';

interface MobileRegistrationPageProps {
  onNavigate?: (path: string) => void;
}

export const MobileRegistrationPage: React.FC<MobileRegistrationPageProps> = ({ onNavigate }) => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token') || '';
  const isRebindMode = params.get('mode') === 'device-rebind';

  const [phase, setPhase] = useState<'loading' | 'error' | 'form' | 'success'>('loading');
  const [tokenError, setTokenError] = useState('');
  const [tokenData, setTokenData] = useState<
    (VerifyRegistrationTokenResponse & { firstTimeBind?: boolean }) | null
  >(null);
  const [alert, setAlert] = useState<AuthAlertState | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [existingPassword, setExistingPassword] = useState('');
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const [deviceName, setDeviceName] = useState(() => detectDeviceMeta().defaultDeviceName);
  const [devicePayload, setDevicePayload] = useState<DeviceRegistrationPayload | null>(null);
  const [deviceStatusState, setDeviceStatusState] = useState<'pending' | 'verified' | 'rejected'>(
    'pending'
  );
  const [bindingDevice, setBindingDevice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function verifyToken() {
      if (!token) {
        if (active) {
          setTokenError('Missing registration QR token. Please scan a valid registration QR code.');
          setPhase('error');
        }
        return;
      }

      if (!isSecureCryptoAvailable() && !isLanP256Available()) {
        if (active) {
          setAlert({
            type: 'warning',
            message: 'Device keystore is unavailable in this browser context.',
          });
        }
      }

      try {
        if (isRebindMode) {
          const data: DeviceRebindVerifyResponse = await qrAuthApi.verifyDeviceRebindToken(token);
          if (!active) return;
          setTokenData({
            employeeId: data.employeeId,
            name: data.name,
            email: data.email,
            designation: data.designation,
            department: '',
            role: 'employee',
            expiresAt: data.expiresAt,
            securityQuestions: data.securityQuestions,
            webauthnOptions: data.webauthnOptions,
            firstTimeBind: data.firstTimeBind,
          });
          if (!data.firstTimeBind) {
            const initialAnswers: Record<number, string> = {};
            (data.securityQuestions || []).forEach((q) => {
              initialAnswers[q.id] = '';
            });
            setAnswers(initialAnswers);
          }
        } else {
          const data = await qrAuthApi.verifyRegistrationToken(token);
          if (!active) return;
          setTokenData(data);
        }
        setPhase('form');
      } catch (err) {
        if (active) {
          setTokenError(err instanceof Error ? err.message : 'Unable to validate QR token.');
          setPhase('error');
        }
      }
    }

    setPhase('loading');
    verifyToken();
    return () => {
      active = false;
    };
  }, [token, isRebindMode]);

  const needsQuestionSelection = !isRebindMode || Boolean(tokenData?.firstTimeBind);
  const passwordEvaluation = evaluatePasswordRules(password, confirmPassword);

  const handleRegisterDevice = async () => {
    if (!tokenData?.webauthnOptions) return;
    setAlert(null);
    setBindingDevice(true);
    try {
      const payload = await registerDevice(tokenData.webauthnOptions, deviceName, 'AUTO');
      setDevicePayload(payload);
      setDeviceStatusState('verified');
      setAlert({
        type: 'success',
        message: 'Mobile device credential created! Click submit below to complete setup.',
      });
    } catch (err) {
      setDevicePayload(null);
      setDeviceStatusState('rejected');
      const msg = err instanceof Error ? err.message : String(err);
      setAlert({ type: 'danger', message: `Device registration failed: ${msg}` });
    } finally {
      setBindingDevice(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (!isRebindMode && !passwordEvaluation.allValid) {
      setAlert({
        type: 'danger',
        message: 'Please meet all password strength requirements and ensure passwords match.',
      });
      return;
    }

    let securityAnswers: Array<{ questionId: number; answer: string }>;
    if (!needsQuestionSelection) {
      const configuredQuestions = tokenData?.securityQuestions || [];
      securityAnswers = configuredQuestions.map((q) => ({
        questionId: Number(q.id),
        answer: (answers[q.id] || '').trim(),
      }));
      if (securityAnswers.length === 0 || securityAnswers.some((a) => !a.answer)) {
        setAlert({
          type: 'danger',
          message:
            configuredQuestions.length === 1
              ? 'Please answer your registered security question.'
              : 'Please answer all registered security questions.',
        });
        return;
      }
    } else {
      const questionId = Number(selectedQuestionId);
      const trimmedAnswer = selectedAnswer.trim();
      if (!questionId || !trimmedAnswer) {
        setAlert({
          type: 'danger',
          message: 'Please select a security question and enter your answer.',
        });
        return;
      }
      securityAnswers = [{ questionId, answer: trimmedAnswer }];
    }

    if (!devicePayload) {
      setAlert({
        type: 'danger',
        message: 'Mobile device registration is mandatory before submitting.',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (isRebindMode) {
        if (!existingPassword) {
          throw new Error('Please enter your current account password.');
        }
        const res = await qrAuthApi.completeDeviceRebind({
          token,
          password: existingPassword,
          securityAnswers,
          device: devicePayload,
        });
        setSuccessMessage(res.message);
      } else {
        const res = await qrAuthApi.completeRegistration({
          token,
          password,
          confirmPassword,
          securityAnswers,
          device: devicePayload,
        });
        setSuccessMessage(res.message);
      }
      setPhase('success');
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Failed to complete registration.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const goTo = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  return (
    <AuthPageShell
      title={isRebindMode ? 'Mobile Device Binding' : 'Mobile QR Onboarding'}
      subtitle={
        isRebindMode
          ? 'Verify your identity and cryptographically bind this mobile phone'
          : 'Complete password setup, security question, and mobile device binding'
      }
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <AuthAlertBanner alert={alert} onClose={() => setAlert(null)} />

        {phase === 'loading' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-8 text-center space-y-2">
            <Loader2 className="w-7 h-7 animate-spin text-[#226144] dark:text-emerald-400 mx-auto" />
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F]">
              Validating secure one-time QR token...
            </p>
          </div>
        )}

        {phase === 'error' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-7 text-center space-y-3">
            <XOctagon className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto" />
            <h2 className="text-base font-bold">QR Code Unavailable</h2>
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F]">{tokenError}</p>
            <button
              type="button"
              onClick={() => goTo('/employee-registration')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Generate New Registration QR</span>
            </button>
          </div>
        )}

        {phase === 'form' && tokenData && (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Verified Employee Summary Card */}
            <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-sm p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D] uppercase tracking-wider">
                  Verified Employee Record
                </span>
                <span className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
                  Expires {new Date(tokenData.expiresAt).toLocaleTimeString()}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#736B5E] dark:text-[#9CA89F] block">
                    Employee ID
                  </span>
                  <span className="font-mono font-bold">{tokenData.employeeId}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#736B5E] dark:text-[#9CA89F] block">
                    Full Name
                  </span>
                  <span className="font-bold">{tokenData.name}</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-[10px] uppercase font-bold text-[#736B5E] dark:text-[#9CA89F] block">
                    Email
                  </span>
                  <span className="font-mono text-[11px] break-all">{tokenData.email}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#736B5E] dark:text-[#9CA89F] block">
                    Designation
                  </span>
                  <span className="font-semibold">{tokenData.designation}</span>
                </div>
              </div>
            </div>

            {/* A. Password Section */}
            <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-sm p-4 space-y-3">
              <h2 className="text-xs font-extrabold flex items-center gap-1.5 text-[#226144] dark:text-emerald-400 uppercase tracking-wider">
                <KeyRound className="w-4 h-4" />
                <span>
                  {isRebindMode ? 'A. Verify Current Password' : 'A. Strong Password Setup'}
                </span>
              </h2>

              {!isRebindMode ? (
                <>
                  <div>
                    <label htmlFor="mobRegPass" className="block text-xs font-bold mb-1">
                      Create Password
                    </label>
                    <PasswordInputField
                      id="mobRegPass"
                      value={password}
                      onChange={setPassword}
                      placeholder="Enter strong password"
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label htmlFor="mobRegConfirmPass" className="block text-xs font-bold mb-1">
                      Confirm Password
                    </label>
                    <PasswordInputField
                      id="mobRegConfirmPass"
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                    />
                  </div>
                  <PasswordRulesChecklist checks={passwordEvaluation.checks} />
                </>
              ) : (
                <div>
                  <label htmlFor="mobExistingPass" className="block text-xs font-bold mb-1">
                    Current Account Password
                  </label>
                  <PasswordInputField
                    id="mobExistingPass"
                    value={existingPassword}
                    onChange={setExistingPassword}
                    placeholder="Enter your existing password"
                  />
                </div>
              )}
            </div>

            {/* B. Security Question Section */}
            <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-sm p-4 space-y-3">
              <h2 className="text-xs font-extrabold flex items-center gap-1.5 text-[#226144] dark:text-emerald-400 uppercase tracking-wider">
                <HelpCircle className="w-4 h-4" />
                <span>B. Security Question</span>
              </h2>
              <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F]">
                {needsQuestionSelection
                  ? 'Select one security question and set your answer. You can use this as an alternate MFA login factor.'
                  : 'Answer your configured security question to authorize binding this new mobile device.'}
              </p>

              {needsQuestionSelection ? (
                <>
                  <div>
                    <label htmlFor="sqSelect" className="block text-xs font-bold mb-1">
                      Select Security Question
                    </label>
                    <select
                      id="sqSelect"
                      value={selectedQuestionId}
                      onChange={(e) => setSelectedQuestionId(e.target.value)}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      required
                    >
                      <option value="">-- Choose a security question --</option>
                      {(tokenData.securityQuestions || []).map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.questionText}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sqAns" className="block text-xs font-bold mb-1">
                      Your Answer
                    </label>
                    <input
                      id="sqAns"
                      type="text"
                      autoComplete="off"
                      placeholder="Enter your answer"
                      value={selectedAnswer}
                      onChange={(e) => setSelectedAnswer(e.target.value)}
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      required
                    />
                  </div>
                </>
              ) : (
                (tokenData.securityQuestions || []).map((q) => (
                  <div key={q.id}>
                    <label htmlFor={`rebind_sq_${q.id}`} className="block text-xs font-bold mb-1">
                      {q.questionText}
                    </label>
                    <input
                      id={`rebind_sq_${q.id}`}
                      type="text"
                      autoComplete="off"
                      placeholder="Your answer"
                      value={answers[q.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      required
                    />
                  </div>
                ))
              )}
            </div>

            {/* C. Cryptographic Mobile Device Binding */}
            <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-sm p-4 space-y-3">
              <h2 className="text-xs font-extrabold flex items-center gap-1.5 text-[#226144] dark:text-emerald-400 uppercase tracking-wider">
                <Smartphone className="w-4 h-4" />
                <span>C. Mobile Device Binding</span>
              </h2>
              <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F]">
                Bind this exact mobile phone using a cryptographic public-private key credential. Future QR logins will only succeed from this registered device.
              </p>

              <div>
                <label htmlFor="deviceLabel" className="block text-xs font-bold mb-1">
                  Device Label
                </label>
                <input
                  id="deviceLabel"
                  type="text"
                  placeholder="e.g. My Work Phone"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                />
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  deviceStatusState === 'verified'
                    ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D]'
                    : deviceStatusState === 'rejected'
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'
                    : 'bg-[#F7F2E8] dark:bg-[#1E2521] border-[#E6DFD3] dark:border-[#2B332E]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {devicePayload ? `${devicePayload.deviceName} Bound` : 'Device Not Yet Registered'}
                  </div>
                  <div className="text-[11px] text-[#6B6358] dark:text-[#9CA89F] truncate">
                    {devicePayload
                      ? `${devicePayload.authType} • ID: ${devicePayload.credentialId.slice(0, 14)}...`
                      : 'Generate your hardware/IndexedDB-bound private key below.'}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 uppercase ${
                    devicePayload
                      ? 'bg-[#226144] text-white'
                      : 'bg-[#E6DFD3] dark:bg-[#2B332E] text-[#5C554E] dark:text-[#C8C3BA]'
                  }`}
                >
                  {devicePayload ? 'Bound' : 'Pending'}
                </span>
              </div>

              <button
                type="button"
                disabled={bindingDevice}
                onClick={handleRegisterDevice}
                className="w-full py-2.5 rounded-xl border border-[#226144] text-[#226144] dark:text-emerald-300 dark:border-emerald-500 hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Fingerprint className="w-4 h-4" />
                <span>
                  {bindingDevice
                    ? 'Generating Cryptographic Device Key...'
                    : 'Register This Mobile Device'}
                </span>
              </button>
              <p className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] leading-relaxed">
                Uses FIDO2/WebAuthn Passkey when supported, or a non-extractable ECDSA P-256 key stored inside this browser&apos;s secure IndexedDB keystore.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white font-bold text-xs shadow-lg shadow-[#226144]/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Submitting...'
                  : isRebindMode
                  ? 'Verify Identity & Bind New Device'
                  : 'Set Password & Request Access'}
              </span>
            </button>
          </form>
        )}

        {phase === 'success' && (
          <div className="bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] rounded-2xl shadow-xl p-7 text-center space-y-3">
            <CheckCircle2 className="w-11 h-11 text-[#226144] dark:text-emerald-400 mx-auto" />
            <h2 className="text-base font-extrabold">
              {isRebindMode ? 'Mobile Device Bound Successfully' : 'Registration Complete'}
            </h2>
            <p className="text-xs text-[#6B6358] dark:text-[#9CA89F] leading-relaxed">
              {successMessage}
            </p>
            <button
              type="button"
              onClick={() => goTo('/employee-login')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer"
            >
              <span>Go to Employee QR Login</span>
            </button>
          </div>
        )}
      </div>
    </AuthPageShell>
  );
};
