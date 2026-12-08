import React, { useEffect, useState } from 'react';
import { BellRing, MessageSquare, RotateCcw, Trash2, X } from 'lucide-react';
import { useChat } from '../../context/ChatContext';

export const ChatAlertsAndDeleteOverlay: React.FC = () => {
  const {
    currentUser,
    users,
    messageToDelete,
    cancelDeleteMessage,
    confirmDeleteMessage,
    pendingDeletes,
    undoDeleteMessage,
    liveNotifications,
    dismissLiveNotification,
    openNotificationChat,
  } = useChat();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const hasTimedItems = liveNotifications.length > 0 || pendingDeletes.length > 0;

  useEffect(() => {
    if (!hasTimedItems) return;
    const initTimer = setTimeout(() => setNowMs(Date.now()), 0);
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 100);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [hasTimedItems]);

  useEffect(() => {
    if (!messageToDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelDeleteMessage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [messageToDelete, cancelDeleteMessage]);

  return (
    <>
      {/* 1. Top-of-Screen 5-Second Live Message Notifications */}
      {liveNotifications.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-[70] w-[calc(100vw-1rem)] max-w-md space-y-2 pointer-events-none"
        >
          {liveNotifications.map((notif) => {
            const remainingMs = Math.max(0, notif.expiresAt - nowMs);
            const remainingSec = Math.max(1, Math.min(5, Math.ceil(remainingMs / 1000)));
            const progressPct = Math.max(0, Math.min(100, (remainingMs / 5000) * 100));

            return (
              <div
                key={notif.id}
                onClick={() => openNotificationChat(notif)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openNotificationChat(notif);
                  }
                }}
                className="pointer-events-auto relative overflow-hidden rounded-2xl bg-[#FCFAF6]/98 dark:bg-[#161E1A]/98 border border-[#226144]/40 dark:border-emerald-500/40 shadow-2xl p-3 flex items-start gap-3 cursor-pointer hover:border-[#226144] dark:hover:border-emerald-400 transition-all backdrop-blur-sm animate-in slide-in-from-top-3 duration-200"
              >
                <div className="relative shrink-0 mt-0.5">
                  <img
                    src={
                      notif.senderAvatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
                    }
                    alt={notif.senderName}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-[#226144]/40"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#226144] text-white flex items-center justify-center ring-2 ring-[#FCFAF6] dark:ring-[#161E1A]">
                    <BellRing className="w-2.5 h-2.5" />
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-extrabold text-[#2D2A26] dark:text-white truncate">
                        {notif.senderName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 shrink-0">
                        <MessageSquare className="w-2.5 h-2.5" />
                        <span className="truncate max-w-[115px]">{notif.groupName}</span>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-[#736B5E] dark:text-emerald-300/90 shrink-0">
                      {remainingSec}s
                    </span>
                  </div>
                  <p className="text-xs text-[#5C554E] dark:text-[#C8C3BA] line-clamp-2 mt-0.5 break-words">
                    {notif.contentPreview}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissLiveNotification(notif.id);
                  }}
                  aria-label="Dismiss notification"
                  className="p-1 rounded-lg text-[#736B5E] dark:text-[#9CA89F] hover:text-[#2D2A26] dark:hover:text-white hover:bg-[#EFE8DA] dark:hover:bg-[#222B25] cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* 5-second countdown indicator bar */}
                <div className="absolute bottom-0 inset-x-0 h-1 bg-[#E6DFD3] dark:bg-[#232D27]">
                  <div
                    className="h-full bg-[#226144] dark:bg-emerald-400 transition-[width] duration-100 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Delete Confirmation Popup */}
      {messageToDelete && (
        <div
          onClick={cancelDeleteMessage}
          className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#2D2A26]/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Delete message confirmation"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xl p-5 space-y-4 text-[#2D2A26] dark:text-[#EAE6DF]"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-extrabold">Do you want to delete message?</h3>
                <p className="text-xs text-[#5C554E] dark:text-[#9CA89F] mt-1">
                  After confirming, you will have a 5-second window to undo this deletion.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#F5EFE6] dark:bg-[#111613] border border-[#DFD6C7] dark:border-[#2B332E] text-xs space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#736B5E] dark:text-[#9CA89F]">
                {messageToDelete.senderId === currentUser.id
                  ? 'Your Message'
                  : users.find((u) => u.id === messageToDelete.senderId)?.name || 'Message Preview'}
              </div>
              <p className="text-[#2D2A26] dark:text-[#EAE6DF] line-clamp-3 break-words">
                {messageToDelete.content?.trim() ||
                  (messageToDelete.attachments && messageToDelete.attachments.length > 0
                    ? `${messageToDelete.attachments.length} attachment(s)`
                    : 'Empty message')}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={cancelDeleteMessage}
                className="px-4 py-2 rounded-xl border border-[#DFD6C7] dark:border-[#2E3732] bg-[#F5EFE6] dark:bg-[#1E2521] hover:bg-[#EAE2D3] dark:hover:bg-[#262F2A] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteMessage}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. 5-Second Undo Delete Countdown Banner */}
      {pendingDeletes.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[75] w-[calc(100vw-1rem)] max-w-md space-y-2 pointer-events-none"
        >
          {pendingDeletes.map((item) => {
            const remainingMs = Math.max(0, item.expiresAt - nowMs);
            const remainingSec = Math.max(1, Math.min(5, Math.ceil(remainingMs / 1000)));
            const progressPct = Math.max(0, Math.min(100, (remainingMs / 5000) * 100));
            const preview =
              item.message.content?.trim() ||
              (item.message.attachments && item.message.attachments.length > 0
                ? `${item.message.attachments.length} attachment(s)`
                : 'Message');

            return (
              <div
                key={item.message.id}
                className="pointer-events-auto relative overflow-hidden rounded-2xl bg-[#18221D] text-white border border-white/15 shadow-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 animate-in slide-in-from-bottom-3 duration-200"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold flex items-center gap-1.5">
                      <span>Message deleted</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white/10 font-mono text-[10px] text-emerald-300">
                        {remainingSec}s
                      </span>
                    </div>
                    <div className="text-[11px] text-white/70 truncate max-w-[190px] sm:max-w-[230px]">
                      {preview}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => undoDeleteMessage(item.message.id)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Undo ({remainingSec}s)</span>
                </button>

                <div className="absolute bottom-0 inset-x-0 h-1 bg-white/10">
                  <div
                    className="h-full bg-emerald-400 transition-[width] duration-100 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
