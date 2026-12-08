import React, { useCallback, useEffect, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import { qrAuthApi } from '../../services/api';
import { signChallengeWithRegisteredDevice } from '../../lib/webauthn-device';
import type {
  DeviceResetRequestItem,
  EmployeeDeviceInfo,
  SecurityQuestion,
} from '../../types';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  AuthAlertBanner,
  PasswordInputField,
  type AuthAlertState,
} from '../auth/QrAuthPrimitives';

export const SecurityDeviceModal: React.FC = () => {
  const { isSecurityDeviceModalOpen, setIsSecurityDeviceModalOpen, currentUser } = useChat();

  const [tab, setTab] = useState<'device' | 'question'>('device');
  const [alert, setAlert] = useState<AuthAlertState | null>(null);
  const [loading, setLoading] = useState(false);

  const [device, setDevice] = useState<EmployeeDeviceInfo | null>(null);
  const [resetHistory, setResetHistory] = useState<DeviceResetRequestItem[]>([]);
  const [bindQrInfo, setBindQrInfo] = useState<DeviceResetRequestItem | null>(null);
  const [generatingBindQr, setGeneratingBindQr] = useState(false);

  const [resetPassword, setResetPassword] = useState('');
  const [resetReason, setResetReason] = useState('');
  const [submittingReset, setSubmittingReset] = useState(false);

  const [selectedQuestions, setSelectedQuestions] = useState<SecurityQuestion[]>([]);
  const [availableQuestions, setAvailableQuestions] = useState<SecurityQuestion[]>([]);
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [sqPassword, setSqPassword] = useState('');
  const [savingSq, setSavingSq] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [dev, hist, sqView] = await Promise.all([
        qrAuthApi.getMyActiveDevice().catch(() => null),
        qrAuthApi.getMyDeviceResets().catch(() => []),
        qrAuthApi.getMySecurityQuestions().catch(() => null),
      ]);
      setDevice(dev);
      setResetHistory(hist || []);
      if (sqView) {
        setSelectedQuestions(sqView.selectedQuestions || []);
        setAvailableQuestions(sqView.availableQuestions || []);
        setSelectedQuestionId(
          String(sqView.selectedQuestions?.[0]?.id ?? sqView.availableQuestions?.[0]?.id ?? '')
        );
      }
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Unable to load security details.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSecurityDeviceModalOpen) {
      setAlert(null);
      setBindQrInfo(null);
      setResetPassword('');
      setResetReason('');
      setNewAnswer('');
      setSqPassword('');
      loadData();
    }
  }, [isSecurityDeviceModalOpen, loadData]);

  if (!isSecurityDeviceModalOpen) return null;

  const handleRequestDeviceReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    if (!resetPassword || resetReason.trim().length < 5) {
      setAlert({
        type: 'danger',
        message: 'Please enter your current password and a clear reason (min 5 characters).',
      });
      return;
    }

    setSubmittingReset(true);
    try {
      await qrAuthApi.requestMyDeviceReset(resetPassword, resetReason.trim());
      setResetPassword('');
      setResetReason('');
      setAlert({
        type: 'success',
        message: 'Device reset request submitted to the administrator for approval.',
      });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Failed to submit device reset request.',
      });
    } finally {
      setSubmittingReset(false);
    }
  };

  const handleGenerateFirstTimeBindQr = async () => {
    setAlert(null);
    setGeneratingBindQr(true);
    try {
      const res = await qrAuthApi.initiateFirstTimeDeviceBindQr();
      setBindQrInfo(res);
      setAlert({
        type: 'success',
        message: 'Scan this one-time QR on your mobile phone to bind it for QR login.',
      });
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Failed to generate device binding QR.',
      });
    } finally {
      setGeneratingBindQr(false);
    }
  };

  const handleUpdateSecurityQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (!sqPassword) {
      setAlert({ type: 'danger', message: 'Please enter your current password.' });
      return;
    }
    const questionId = Number(selectedQuestionId);
    const trimmedAnswer = newAnswer.trim();
    if (!questionId || !trimmedAnswer) {
      setAlert({
        type: 'danger',
        message: 'Please select a security question and enter your answer.',
      });
      return;
    }

    setSavingSq(true);
    try {
      let deviceProof: Record<string, unknown> = {};
      if (device && device.active) {
        const challengeInfo = await qrAuthApi.getMyDeviceChallenge();
        const signed = await signChallengeWithRegisteredDevice(challengeInfo);
        deviceProof = {
          challenge: challengeInfo.challenge,
          ...signed,
        };
      }

      const res = await qrAuthApi.updateMySecurityQuestions({
        currentPassword: sqPassword,
        ...deviceProof,
        securityAnswers: [{ questionId, answer: trimmedAnswer }],
      });

      setSqPassword('');
      setNewAnswer('');
      await loadData();
      setAlert({ type: 'success', message: res.message });
    } catch (err) {
      setAlert({
        type: 'danger',
        message: err instanceof Error ? err.message : 'Failed to update security question.',
      });
    } finally {
      setSavingSq(false);
    }
  };

  const handleCopyBindUrl = async () => {
    if (!bindQrInfo?.rebindUrl) return;
    try {
      await navigator.clipboard.writeText(bindQrInfo.rebindUrl);
      setAlert({ type: 'info', message: 'Binding URL copied to clipboard.' });
    } catch {
      setAlert({ type: 'warning', message: 'Copy failed. Open link directly.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-xl max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] flex items-center justify-center text-[#226144] dark:text-emerald-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Mobile Device &amp; Security</h2>
              <p className="text-xs text-[#5C554E] dark:text-[#9CA89F]">
                {currentUser.name} ({currentUser.employeeId || `@${currentUser.username}`})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSecurityDeviceModalOpen(false)}
            className="p-1.5 rounded-lg text-[#5C554E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="grid grid-cols-2 gap-1.5 p-2 bg-[#F5EFE6] dark:bg-[#1E2521] border-b border-[#E6DFD3] dark:border-[#2B332E] shrink-0">
          <button
            type="button"
            onClick={() => setTab('device')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              tab === 'device'
                ? 'bg-[#226144] text-white shadow-xs'
                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Bound Mobile Device</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('question')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              tab === 'question'
                ? 'bg-[#226144] text-white shadow-xs'
                : 'text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Security Question</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <AuthAlertBanner alert={alert} onClose={() => setAlert(null)} />

          {loading ? (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#226144] dark:text-emerald-400 mx-auto" />
              <p className="text-xs text-[#736B5E] dark:text-[#9CA89F]">Loading security info...</p>
            </div>
          ) : tab === 'device' ? (
            <>
              {/* Bound Device Info */}
              <div className="p-4 rounded-xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
                    <span>Registered Mobile Credential</span>
                  </span>
                  {device ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border border-[#CFE4D7] dark:border-[#2C523D]">
                      Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                      Not Bound
                    </span>
                  )}
                </div>

                {device ? (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                        Device Name
                      </span>
                      <span className="font-bold">{device.deviceName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                        Protocol
                      </span>
                      <span className="font-mono font-semibold">{device.authType}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                        Credential ID
                      </span>
                      <span className="font-mono text-[11px]">{device.credentialIdPreview}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                        Bound On
                      </span>
                      <span className="text-[11px]">
                        {new Date(device.registeredAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#6B6358] dark:text-[#9CA89F]">
                      No mobile phone is bound to this account yet. Bind a mobile phone to enable passwordless/MFA QR login.
                    </p>
                    <button
                      type="button"
                      disabled={generatingBindQr}
                      onClick={handleGenerateFirstTimeBindQr}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>
                        {generatingBindQr ? 'Generating QR...' : 'Generate Mobile Binding QR'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {bindQrInfo?.rebindQrImage && (
                <div className="p-4 rounded-xl bg-[#EAF3ED] dark:bg-[#1F3A2B] border border-[#CFE4D7] dark:border-[#2C523D] text-center space-y-2.5">
                  <div className="inline-block p-2.5 bg-white rounded-xl border border-[#E6DFD3]">
                    <img
                      src={bindQrInfo.rebindQrImage}
                      alt="Bind Mobile Device QR"
                      className="w-44 h-44 object-contain"
                    />
                  </div>
                  <div className="text-[10px] font-mono break-all text-[#226144] dark:text-emerald-200">
                    {bindQrInfo.rebindUrl}
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <a
                      href={bindQrInfo.rebindUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#226144] text-white text-xs font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Binding Page</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyBindUrl}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#181D1A] border border-[#DFD6C7] dark:border-[#2B332E] text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Device Reset Form (when bound) */}
              {device && (
                <form
                  onSubmit={handleRequestDeviceReset}
                  className="p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#111613] border border-[#E6DFD3] dark:border-[#2B332E] space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <RefreshCw className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
                    <span>Request Mobile Device Replacement</span>
                  </div>
                  <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F]">
                    Changing your phone? Submit a reset request for Administrator approval to receive a one-time re-binding QR code.
                  </p>
                  <div>
                    <label className="block text-xs font-bold mb-1">Confirm Current Password</label>
                    <PasswordInputField
                      value={resetPassword}
                      onChange={setResetPassword}
                      placeholder="Current password"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Reason for Replacement</label>
                    <textarea
                      rows={2}
                      value={resetReason}
                      onChange={(e) => setResetReason(e.target.value)}
                      placeholder="e.g. Upgraded to a new work phone"
                      className="w-full bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingReset}
                    className="w-full py-2 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {submittingReset ? 'Submitting...' : 'Submit Device Reset Request'}
                  </button>
                </form>
              )}

              {/* Reset History */}
              {resetHistory.length > 0 && (
                <div className="rounded-xl border border-[#E6DFD3] dark:border-[#2B332E] overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#F7F2E8] dark:bg-[#1E2521] text-[11px] font-bold border-b border-[#E6DFD3] dark:border-[#2B332E]">
                    Reset Request History
                  </div>
                  <div className="divide-y divide-[#E6DFD3] dark:divide-[#2B332E] text-xs">
                    {resetHistory.map((h) => (
                      <div key={h.id} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{h.reason}</div>
                          <div className="text-[10px] text-[#736B5E] dark:text-[#9CA89F]">
                            {new Date(h.requestedAt).toLocaleString()}
                            {h.reviewNotes ? ` • ${h.reviewNotes}` : ''}
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                            h.requestStatus === 'APPROVED'
                              ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300'
                              : h.requestStatus === 'REJECTED'
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {h.requestStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-1.5">
                <span className="text-xs font-bold block">Currently Configured Question</span>
                <p className="text-[11px] text-[#6B6358] dark:text-[#9CA89F]">
                  Stored answers are hashed and never displayed. This question is used for alternate QR login verification.
                </p>
                {selectedQuestions.length === 0 ? (
                  <div className="text-xs italic text-[#8C8375]">No security question configured yet.</div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] text-xs font-semibold">
                    {selectedQuestions[0].questionText}
                  </div>
                )}
              </div>

              <form onSubmit={handleUpdateSecurityQuestion} className="space-y-3" noValidate>
                <div>
                  <label className="block text-xs font-bold mb-1">Current Password</label>
                  <PasswordInputField
                    value={sqPassword}
                    onChange={setSqPassword}
                    placeholder="Enter current password"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Select Security Question</label>
                  <select
                    value={selectedQuestionId}
                    onChange={(e) => setSelectedQuestionId(e.target.value)}
                    className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                  >
                    {availableQuestions.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.questionText}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">New Answer</label>
                  <input
                    type="text"
                    autoComplete="off"
                    placeholder="Enter your answer"
                    value={newAnswer}
                    onChange={(e) => setNewAnswer(e.target.value)}
                    className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#226144]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingSq}
                  className="w-full py-2.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {savingSq
                      ? 'Saving Security Question...'
                      : device
                      ? 'Verify Device & Save Question'
                      : 'Save Security Question'}
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
