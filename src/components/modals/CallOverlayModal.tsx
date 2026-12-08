import React, { useEffect, useRef, useState } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  Phone,
  PhoneOff,
  PhoneCall,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Minimize2,
  Maximize2,
  X,
  AlertCircle,
} from 'lucide-react';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CallOverlayModal: React.FC = () => {
  const {
    activeCall,
    currentUser,
    localStream,
    remoteStream,
    isMuted,
    isCameraOff,
    callMediaNotice,
    callError,
    callDurationSeconds,
    acceptIncomingCall,
    rejectIncomingCall,
    endActiveCall,
    dismissCallError,
    toggleMute,
    toggleCamera,
  } = useChat();

  const [isMinimized, setIsMinimized] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (!activeCall) {
      setIsMinimized(false);
    }
  }, [activeCall?.id]);

  // Attach MediaStreams to HTML media elements
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null;
    }
  }, [localStream, activeCall?.status, isMinimized]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream || null;
    }
  }, [remoteStream, activeCall?.status, isMinimized]);

  // Gentle synthesized ringtone chime while call is ringing for callee
  useEffect(() => {
    if (
      !activeCall ||
      activeCall.status !== 'RINGING' ||
      activeCall.calleeId !== currentUser.id
    ) {
      return;
    }

    let AudioCtx: typeof AudioContext | undefined;
    if (typeof window !== 'undefined') {
      AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    }
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    const playTone = () => {
      try {
        if (!ctx) ctx = new AudioCtx!();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.16);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.46);
      } catch {
        // Ignore browser autoplay restrictions before user gesture
      }
    };

    playTone();
    const interval = window.setInterval(playTone, 2400);
    return () => {
      window.clearInterval(interval);
      if (ctx) {
        ctx.close().catch(() => {});
      }
    };
  }, [activeCall?.id, activeCall?.status, activeCall?.calleeId, currentUser.id]);

  if (!activeCall && !callError) return null;

  if (!activeCall && callError) {
    return (
      <div className="fixed bottom-3 inset-x-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 sm:max-w-sm bg-rose-50 dark:bg-rose-950/90 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-100 rounded-2xl shadow-xl p-3.5 flex items-start gap-2.5 text-xs">
        <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
        <div className="flex-1">{callError}</div>
        <button
          type="button"
          onClick={dismissCallError}
          className="text-rose-600 dark:text-rose-300 hover:text-rose-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (!activeCall) return null;

  const isIncoming = activeCall.calleeId === currentUser.id;
  const partnerName = isIncoming ? activeCall.callerName : activeCall.calleeName;
  const partnerAvatar = isIncoming ? activeCall.callerAvatar : activeCall.calleeAvatar;
  const partnerRole = isIncoming ? activeCall.callerRole : activeCall.calleeRole;
  const partnerTitle = isIncoming ? activeCall.callerTitle : activeCall.calleeTitle;
  const partnerPhone = isIncoming ? activeCall.callerPhone : activeCall.calleePhone;

  const isRinging = activeCall.status === 'RINGING';
  const isConnected = activeCall.status === 'ACTIVE';
  const isEndedState =
    activeCall.status === 'ENDED' ||
    activeCall.status === 'REJECTED' ||
    activeCall.status === 'MISSED';

  // Minimized floating call pill while on active call
  if (isMinimized && isConnected) {
    return (
      <div className="fixed bottom-3 inset-x-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 bg-[#182920] text-white border border-[#2C523D] rounded-2xl shadow-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between sm:justify-start gap-3">
        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
        <img
          src={
            partnerAvatar ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100'
          }
          alt={partnerName}
          className="w-9 h-9 rounded-full object-cover ring-2 ring-emerald-400"
        />
        <div className="min-w-0">
          <div className="text-xs font-bold truncate max-w-[140px]">{partnerName}</div>
          <div className="text-[11px] font-mono text-emerald-300">
            {formatDuration(callDurationSeconds)}
          </div>
        </div>
        <button
          type="button"
          onClick={toggleMute}
          className={`p-2 rounded-full cursor-pointer ${
            isMuted ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          title="Expand Call View"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={endActiveCall}
          className="p-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
          title="End Call"
        >
          <PhoneOff className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Call with ${partnerName}`}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl bg-gradient-to-b from-[#16261D] to-[#0F1713] text-white border border-[#2C4638] shadow-2xl"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            {activeCall.callType === 'video' ? (
              <Video className="w-4 h-4" />
            ) : (
              <PhoneCall className="w-4 h-4" />
            )}
            <span>
              {activeCall.callType === 'video' ? 'Portal Video Call' : 'Portal Voice Call'}
            </span>
          </div>
          {isConnected && (
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 transition-colors cursor-pointer"
              title="Minimize Call Window"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Main Body */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          {/* Video Canvas when video call is connected */}
          {isConnected && activeCall.callType === 'video' && (remoteStream || localStream) ? (
            <div className="relative w-full h-56 rounded-2xl overflow-hidden bg-black/50 border border-white/10">
              {remoteStream ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/80 text-xs">
                  <img
                    src={
                      partnerAvatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
                    }
                    alt={partnerName}
                    className="w-16 h-16 rounded-full object-cover ring-2 ring-emerald-400"
                  />
                  <span>Waiting for remote camera...</span>
                </div>
              )}
              {localStream && !isCameraOff && (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="absolute bottom-2.5 right-2.5 w-24 h-20 rounded-xl object-cover border-2 border-emerald-400 shadow-lg bg-black"
                />
              )}
            </div>
          ) : (
            <div className="relative mt-2">
              <div
                className={`w-24 h-24 rounded-full p-1 ${
                  isRinging
                    ? 'ring-4 ring-emerald-400/60 animate-pulse'
                    : isConnected
                    ? 'ring-4 ring-emerald-500/80'
                    : 'ring-2 ring-white/20'
                }`}
              >
                <img
                  src={
                    partnerAvatar ||
                    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
                  }
                  alt={partnerName}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Partner Name, Role & Mobile */}
          <div>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <h3 className="text-xl font-extrabold tracking-tight">{partnerName}</h3>
              {partnerRole && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 border border-white/20 uppercase">
                  {partnerRole}
                </span>
              )}
            </div>
            {partnerTitle && (
              <p className="text-xs text-emerald-100/80 mt-0.5">{partnerTitle}</p>
            )}
            {partnerPhone && (
              <p className="text-xs font-mono text-emerald-300 mt-1 flex items-center justify-center gap-1">
                <Phone className="w-3 h-3" />
                <span>{partnerPhone}</span>
              </p>
            )}
          </div>

          {/* Call Status Line */}
          <div className="text-xs font-semibold">
            {isRinging && isIncoming && (
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 animate-pulse">
                Incoming {activeCall.callType === 'video' ? 'Video' : 'Voice'} Call...
              </span>
            )}
            {isRinging && !isIncoming && (
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 animate-pulse">
                Calling / Ringing...
              </span>
            )}
            {isConnected && (
              <span className="px-3.5 py-1 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 font-mono text-sm">
                Connected • {formatDuration(callDurationSeconds)}
              </span>
            )}
            {isEndedState && (
              <span className="px-3 py-1 rounded-full bg-rose-500/25 text-rose-200 border border-rose-400/40">
                {activeCall.status === 'REJECTED'
                  ? 'Call Declined'
                  : activeCall.status === 'MISSED'
                  ? 'No Answer'
                  : 'Call Ended'}
              </span>
            )}
          </div>

          {callMediaNotice && (
            <div className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-[11px] text-amber-200">
              {callMediaNotice}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-center gap-4">
            {isRinging && isIncoming ? (
              <>
                <button
                  type="button"
                  onClick={rejectIncomingCall}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>Decline</span>
                </button>
                <button
                  type="button"
                  onClick={acceptIncomingCall}
                  className="flex items-center gap-2 px-5 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition-transform hover:scale-105 cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Accept Call</span>
                </button>
              </>
            ) : (
              <>
                {isConnected && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`p-3.5 rounded-full border transition-colors cursor-pointer ${
                      isMuted
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                    }`}
                    title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
                  >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                )}

                {isConnected && activeCall.callType === 'video' && (
                  <button
                    type="button"
                    onClick={toggleCamera}
                    className={`p-3.5 rounded-full border transition-colors cursor-pointer ${
                      isCameraOff
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-white/15 hover:bg-white/25 border-white/20 text-white'
                    }`}
                    title={isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
                  >
                    {isCameraOff ? (
                      <VideoOff className="w-5 h-5" />
                    ) : (
                      <Video className="w-5 h-5" />
                    )}
                  </button>
                )}

                {!isEndedState && (
                  <button
                    type="button"
                    onClick={endActiveCall}
                    className="flex items-center gap-2 px-6 py-3.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg transition-transform hover:scale-105 cursor-pointer"
                    title="End Call"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>{isRinging ? 'Cancel Call' : 'End Call'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
