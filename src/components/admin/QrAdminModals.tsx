import React from 'react';
import type { DeviceResetRequestItem, QrOnboardingRequestItem } from '../../types';
import { Copy, ExternalLink, QrCode, ShieldAlert, Smartphone, X } from 'lucide-react';

export const QrOnboardingDetailsModal: React.FC<{
  detail: QrOnboardingRequestItem | null;
  onClose: () => void;
}> = ({ detail, onClose }) => {
  if (!detail) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
            <span>QR Registration &amp; Device Details</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Employee ID
              </span>
              <span className="font-mono font-bold">{detail.employeeId}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Name
              </span>
              <span className="font-bold">{detail.employeeName}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Email
              </span>
              <span className="font-mono text-[11px] break-all">{detail.email}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Designation &amp; Role
              </span>
              <span className="font-semibold">
                {detail.designation} ({detail.role.toUpperCase()})
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Requested At
              </span>
              <span>{new Date(detail.requestedAt).toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase text-[#736B5E] dark:text-[#9CA89F] block">
                Security Question
              </span>
              <span>{detail.securityQuestionCount} configured (Salted Hash)</span>
            </div>
          </div>

          {detail.device ? (
            <div className="p-3.5 rounded-xl bg-[#F7F2E8] dark:bg-[#1E2521] border border-[#E6DFD3] dark:border-[#2B332E] space-y-2">
              <div className="font-bold text-[#226144] dark:text-emerald-300">
                Bound Mobile Device Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                    Device Name
                  </span>
                  <span className="font-semibold">{detail.device.deviceName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                    Type
                  </span>
                  <span>{detail.device.deviceType}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                    Protocol
                  </span>
                  <span className="font-mono font-bold">{detail.device.authType}</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] block">
                    Credential Preview
                  </span>
                  <span className="font-mono text-[11px]">{detail.device.credentialIdPreview}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200">
              No cryptographic device bound.
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#EFE9DF] dark:bg-[#222B25] text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const QrRejectReasonModal: React.FC<{
  isOpen: boolean;
  reason: string;
  onReasonChange: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}> = ({ isOpen, reason, onReasonChange, onClose, onSubmit }) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-md overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]"
      >
        <div className="px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521]">
          <h3 className="text-sm font-bold flex items-center gap-2 text-rose-700 dark:text-rose-400">
            <ShieldAlert className="w-4 h-4" />
            <span>Reject QR Security Request</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="qrRejectReason" className="block text-xs font-bold mb-1.5">
              Rejection Reason <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="qrRejectReason"
              rows={3}
              required
              minLength={3}
              placeholder="Provide a clear reason for rejecting..."
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              className="w-full bg-[#FAF7F2] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2E3732] rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-rose-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const DeviceRebindQrModal: React.FC<{
  rebindInfo: DeviceResetRequestItem | null;
  onClose: () => void;
}> = ({ rebindInfo, onClose }) => {
  if (!rebindInfo) return null;

  const handleCopy = async () => {
    if (!rebindInfo.rebindUrl) return;
    try {
      await navigator.clipboard.writeText(rebindInfo.rebindUrl);
    } catch {
      // ignore
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FCFAF6] dark:bg-[#181D1A] rounded-2xl shadow-xl border border-[#E6DFD3] dark:border-[#2B332E] w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden text-[#2D2A26] dark:text-[#EAE6DF]"
      >
        <div className="px-4 sm:px-6 py-4 border-b border-[#E6DFD3] dark:border-[#2B332E] flex items-center justify-between bg-[#F7F2E8] dark:bg-[#1E2521] shrink-0">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#226144] dark:text-emerald-400" />
            <span>One-Time Device Binding QR</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#EAE2D3] dark:hover:bg-[#2B332E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 text-center space-y-3 text-xs overflow-y-auto flex-1">
          <p className="text-[#6B6358] dark:text-[#9CA89F]">
            Previous device credentials (if any) have been revoked. Share this one-time QR code with{' '}
            <strong>
              {rebindInfo.employeeName} ({rebindInfo.employeeId})
            </strong>{' '}
            to bind their mobile phone.
          </p>

          {rebindInfo.rebindQrImage && (
            <div className="inline-block p-2.5 sm:p-3 bg-white rounded-2xl border border-[#E6DFD3] shadow-sm">
              <img
                src={rebindInfo.rebindQrImage}
                alt="Device Rebind QR"
                className="w-40 h-40 sm:w-48 sm:h-48 object-contain"
              />
            </div>
          )}

          {rebindInfo.resetTokenExpiresAt && (
            <div className="text-[11px] font-mono text-[#736B5E] dark:text-[#9CA89F]">
              Expires at: {new Date(rebindInfo.resetTokenExpiresAt).toLocaleString()}
            </div>
          )}

          {rebindInfo.rebindUrl && (
            <div className="text-[10px] font-mono break-all bg-[#FAF7F2] dark:bg-[#111613] p-2 rounded-lg border border-[#E6DFD3] dark:border-[#2B332E]">
              {rebindInfo.rebindUrl}
            </div>
          )}

          <div className="flex justify-center gap-2 pt-2">
            {rebindInfo.rebindUrl && (
              <a
                href={rebindInfo.rebindUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#226144] text-white font-bold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Binding Page</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] font-bold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy URL</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
