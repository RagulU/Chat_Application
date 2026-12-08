import { useCallback, useEffect, useRef, useState } from 'react';
import { chatApi, getAuthToken, getHtMeetWebSocketUrl } from '../services/api';
import type { HtMeetingMessage, HtMeetingParticipant, HtMeetingRoom, HtMeetingSignal } from '../types';

export type MediaPermissionState = 'checking' | 'granted' | 'denied' | 'unavailable';

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface UseHtMeetOptions {
  isOpen: boolean;
  isMinimized: boolean;
  currentUserId: string;
  initialJoinCode?: string | null;
  defaultTitle?: string | null;
  defaultGroupId?: string | null;
}

export function useHtMeet({
  isOpen,
  isMinimized,
  currentUserId,
  initialJoinCode,
  defaultTitle,
  defaultGroupId,
}: UseHtMeetOptions) {
  const [liveMeetings, setLiveMeetings] = useState<HtMeetingRoom[]>([]);
  const [room, setRoom] = useState<HtMeetingRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [createTitleInput, setCreateTitleInput] = useState('');
  const [createdInvite, setCreatedInvite] = useState<{ room: HtMeetingRoom; link: string } | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [banner, setBanner] = useState<{ type: 'error' | 'info' | 'success'; message: string } | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Pre-join preview & in-meeting media state
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const [micPermission, setMicPermission] = useState<MediaPermissionState>('checking');
  const [camPermission, setCamPermission] = useState<MediaPermissionState>('checking');

  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);

  const micMutedRef = useRef(micMuted);
  micMutedRef.current = micMuted;
  const cameraOffRef = useRef(cameraOff);
  cameraOffRef.current = cameraOff;

  const roomRef = useRef<HtMeetingRoom | null>(null);
  roomRef.current = room;
  const localStreamRef = useRef<MediaStream | null>(null);
  localStreamRef.current = localStream;
  const previewStreamRef = useRef<MediaStream | null>(null);
  previewStreamRef.current = previewStream;
  const screenStreamRef = useRef<MediaStream | null>(null);
  screenStreamRef.current = screenStream;

  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteMediaStreamsRef = useRef<Map<string, MediaStream>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const lastSignalIdRef = useRef<number>(0);
  const processedSignalIdsRef = useRef<Set<number>>(new Set());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

  const stopMediaTracks = (stream: MediaStream | null) => {
    if (!stream) return;
    stream.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        // ignore
      }
    });
  };

  const cleanupActiveSession = useCallback(() => {
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    peersRef.current.forEach((pc) => {
      try {
        pc.close();
      } catch {
        // ignore
      }
    });
    peersRef.current.clear();
    remoteMediaStreamsRef.current.clear();
    pendingIceRef.current.clear();
    processedSignalIdsRef.current.clear();
    lastSignalIdRef.current = 0;

    stopMediaTracks(localStreamRef.current);
    stopMediaTracks(screenStreamRef.current);
    setLocalStream(null);
    setScreenStream(null);
    setRemoteStreams({});
    setScreenSharing(false);
    setHandRaised(false);
    setDurationSeconds(0);
  }, []);

  const hasLiveAudioAndVideo = (stream: MediaStream | null): boolean => {
    if (!stream) return false;
    const hasAudio = stream.getAudioTracks().some((t) => t.readyState === 'live');
    const hasVideo = stream.getVideoTracks().some((t) => t.readyState === 'live');
    return hasAudio && hasVideo;
  };

  const requestMediaPermissions = useCallback(async (): Promise<MediaStream | null> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicPermission('unavailable');
      setCamPermission('unavailable');
      setMediaNotice(
        'Microphone and camera access require HTTPS or http://localhost. Please switch to a secure URL and grant both permissions.'
      );
      return null;
    }

    if (hasLiveAudioAndVideo(previewStreamRef.current)) {
      const existing = previewStreamRef.current!;
      existing.getAudioTracks().forEach((t) => {
        t.enabled = !micMutedRef.current;
      });
      existing.getVideoTracks().forEach((t) => {
        t.enabled = !cameraOffRef.current;
      });
      setMicPermission('granted');
      setCamPermission('granted');
      setMediaNotice(null);
      return existing;
    }

    stopMediaTracks(previewStreamRef.current);
    previewStreamRef.current = null;
    setPreviewStream(null);
    setMicPermission('checking');
    setCamPermission('checking');

    const tryAcquireBoth = async (strictVideo: boolean): Promise<MediaStream | null> => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: strictVideo
            ? { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }
            : true,
        });
        const audioOk = stream.getAudioTracks().some((t) => t.readyState === 'live');
        const videoOk = stream.getVideoTracks().some((t) => t.readyState === 'live');
        if (audioOk && videoOk) {
          stream.getAudioTracks().forEach((t) => {
            t.enabled = !micMutedRef.current;
          });
          stream.getVideoTracks().forEach((t) => {
            t.enabled = !cameraOffRef.current;
          });
          setMicPermission('granted');
          setCamPermission('granted');
          setMediaNotice(null);
          previewStreamRef.current = stream;
          setPreviewStream(stream);
          return stream;
        }
        stopMediaTracks(stream);
      } catch {
        // inspect individual devices below
      }
      return null;
    };

    const combined = await tryAcquireBoth(true);
    if (combined) return combined;

    const relaxed = await tryAcquireBoth(false);
    if (relaxed) return relaxed;

    // Probe individually so we can report which permission is missing/blocked
    let micOk = false;
    let camOk = false;
    try {
      const audioProbe = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micOk = audioProbe.getAudioTracks().some((t) => t.readyState === 'live');
      stopMediaTracks(audioProbe);
    } catch {
      micOk = false;
    }
    try {
      const videoProbe = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      camOk = videoProbe.getVideoTracks().some((t) => t.readyState === 'live');
      stopMediaTracks(videoProbe);
    } catch {
      camOk = false;
    }

    setMicPermission(micOk ? 'granted' : 'denied');
    setCamPermission(camOk ? 'granted' : 'denied');

    if (micOk && camOk) {
      const retried = await tryAcquireBoth(false);
      if (retried) return retried;
    }

    const missingParts: string[] = [];
    if (!micOk) missingParts.push('Microphone');
    if (!camOk) missingParts.push('Camera');
    setMediaNotice(
      `Permission required for ${missingParts.join(' and ')} before joining HT Meet. Allow access in your browser prompt/address bar, then click "Allow Mic & Camera".`
    );
    return null;
  }, []);

  const inRoom = Boolean(room);

  // Initialize pre-join preview stream & check both permissions when opening lobby
  useEffect(() => {
    if (!isOpen || inRoom) {
      if (!isOpen && !inRoom) {
        stopMediaTracks(previewStreamRef.current);
        previewStreamRef.current = null;
        setPreviewStream(null);
      }
      return;
    }

    let cancelled = false;
    (async () => {
      const stream = await requestMediaPermissions();
      if (cancelled && stream && !roomRef.current) {
        stopMediaTracks(stream);
        if (previewStreamRef.current === stream) {
          previewStreamRef.current = null;
          setPreviewStream(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, inRoom, requestMediaPermissions]);

  // Sync deep-link code / default title when opened
  useEffect(() => {
    if (!isOpen) return;
    if (initialJoinCode) {
      setJoinCodeInput(initialJoinCode);
    }
    if (defaultTitle) {
      setCreateTitleInput(defaultTitle);
    }
  }, [isOpen, initialJoinCode, defaultTitle]);

  // Poll live HT Meet directory while lobby is visible
  const refreshLobby = useCallback(async () => {
    if (!getAuthToken()) return;
    const res = await chatApi.meetings.list();
    if (res.success && Array.isArray(res.data)) {
      setLiveMeetings(res.data);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || room || isMinimized) return;
    refreshLobby();
    const timer = setInterval(refreshLobby, 4000);
    return () => clearInterval(timer);
  }, [isOpen, room, isMinimized, refreshLobby]);

  // Elapsed timer when inside active meeting
  useEffect(() => {
    if (!room) {
      setDurationSeconds(0);
      return;
    }
    const createdMs = Date.parse(room.startedAt || room.createdAt);
    const updateElapsed = () => {
      const base = Number.isFinite(createdMs) ? createdMs : Date.now();
      setDurationSeconds(Math.max(0, Math.floor((Date.now() - base) / 1000)));
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [room?.meetingCode, room?.startedAt, room?.createdAt]);

  const dispatchSignal = useCallback(
    async (meetingCode: string, toUserId: string, signalType: string, payload: string) => {
      // Persist signal in backend so polling + WS both deliver even while peer WS is connecting
      await chatApi.meetings.sendSignal(meetingCode, { toUserId, signalType, payload });
    },
    []
  );

  const attachLocalTracksToPeer = useCallback((pc: RTCPeerConnection) => {
    const activeVideoStream = screenStreamRef.current || localStreamRef.current;
    const activeAudioStream = localStreamRef.current;
    const senders = pc.getSenders();

    const audioTrack = activeAudioStream?.getAudioTracks().find((t) => t.readyState === 'live') || null;
    if (audioTrack && activeAudioStream) {
      const existingAudioSender = senders.find((s) => s.track?.kind === 'audio');
      if (existingAudioSender) {
        if (existingAudioSender.track?.id !== audioTrack.id) {
          existingAudioSender.replaceTrack(audioTrack).catch(() => {});
        }
      } else {
        const emptyAudioTransceiver = pc
          .getTransceivers()
          .find((t) => !t.sender.track && t.receiver.track?.kind === 'audio');
        if (emptyAudioTransceiver) {
          emptyAudioTransceiver.direction = 'sendrecv';
          emptyAudioTransceiver.sender.replaceTrack(audioTrack).catch(() => {});
        } else {
          pc.addTrack(audioTrack, activeAudioStream);
        }
      }
    }

    const videoTrack = activeVideoStream?.getVideoTracks().find((t) => t.readyState === 'live') || null;
    if (videoTrack && activeVideoStream) {
      const existingVideoSender = senders.find((s) => s.track?.kind === 'video');
      if (existingVideoSender) {
        if (existingVideoSender.track?.id !== videoTrack.id) {
          existingVideoSender.replaceTrack(videoTrack).catch(() => {});
        }
      } else {
        const emptyVideoTransceiver = pc
          .getTransceivers()
          .find((t) => !t.sender.track && t.receiver.track?.kind === 'video');
        if (emptyVideoTransceiver) {
          emptyVideoTransceiver.direction = 'sendrecv';
          emptyVideoTransceiver.sender.replaceTrack(videoTrack).catch(() => {});
        } else {
          pc.addTrack(videoTrack, activeVideoStream);
        }
      }
    }
  }, []);

  const ensurePeerConnection = useCallback(
    (peerUserId: string, meetingCode: string): RTCPeerConnection | null => {
      if (typeof RTCPeerConnection === 'undefined') return null;
      const existing = peersRef.current.get(peerUserId);
      if (existing && existing.connectionState !== 'closed') {
        attachLocalTracksToPeer(existing);
        return existing;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      attachLocalTracksToPeer(pc);

      pc.ontrack = (event) => {
        let peerStream = remoteMediaStreamsRef.current.get(peerUserId);
        if (!peerStream) {
          peerStream = new MediaStream();
          remoteMediaStreamsRef.current.set(peerUserId, peerStream);
        }
        peerStream
          .getTracks()
          .filter((t) => t.kind === event.track.kind && t.id !== event.track.id)
          .forEach((oldTrack) => peerStream!.removeTrack(oldTrack));
        if (!peerStream.getTracks().some((t) => t.id === event.track.id)) {
          peerStream.addTrack(event.track);
        }

        const pushSnapshot = () => {
          const latest = remoteMediaStreamsRef.current.get(peerUserId);
          if (latest) {
            setRemoteStreams((prev) => ({
              ...prev,
              [peerUserId]: new MediaStream(latest.getTracks()),
            }));
          }
        };

        pushSnapshot();
        event.track.onunmute = pushSnapshot;
        event.track.onended = pushSnapshot;
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          dispatchSignal(meetingCode, peerUserId, 'ICE', JSON.stringify(event.candidate.toJSON()));
        }
      };

      peersRef.current.set(peerUserId, pc);
      return pc;
    },
    [attachLocalTracksToPeer, dispatchSignal]
  );

  const flushPendingIce = useCallback(async (peerUserId: string, pc: RTCPeerConnection) => {
    if (!pc.remoteDescription) return;
    const queued = pendingIceRef.current.get(peerUserId);
    if (!queued || queued.length === 0) return;
    pendingIceRef.current.delete(peerUserId);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore stale ICE
      }
    }
  }, []);

  const handleIncomingSignal = useCallback(
    async (sig: Pick<HtMeetingSignal, 'fromUserId' | 'signalType' | 'payload'> & { id?: number }) => {
      if (sig.id) {
        if (processedSignalIdsRef.current.has(sig.id)) return;
        processedSignalIdsRef.current.add(sig.id);
        if (sig.id > lastSignalIdRef.current) {
          lastSignalIdRef.current = sig.id;
        }
      }

      const activeRoom = roomRef.current;
      if (!activeRoom || sig.fromUserId === currentUserId) return;

      const pc = ensurePeerConnection(sig.fromUserId, activeRoom.meetingCode);
      if (!pc) return;

      const type = sig.signalType.toUpperCase();
      const polite = currentUserId > sig.fromUserId;
      try {
        if (type === 'OFFER' || type === 'RENEGOTIATE') {
          const desc = new RTCSessionDescription(JSON.parse(sig.payload));
          if (pc.signalingState !== 'stable') {
            if (!polite) {
              return;
            }
            try {
              await pc.setLocalDescription({ type: 'rollback' });
            } catch {
              // ignore rollback if not supported cleanly
            }
          }
          attachLocalTracksToPeer(pc);
          await pc.setRemoteDescription(desc);
          await flushPendingIce(sig.fromUserId, pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await dispatchSignal(activeRoom.meetingCode, sig.fromUserId, 'ANSWER', JSON.stringify(answer));
        } else if (type === 'ANSWER') {
          if (pc.signalingState === 'have-local-offer') {
            const desc = new RTCSessionDescription(JSON.parse(sig.payload));
            await pc.setRemoteDescription(desc);
            await flushPendingIce(sig.fromUserId, pc);
          }
        } else if (type === 'ICE') {
          const init = JSON.parse(sig.payload) as RTCIceCandidateInit;
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(init));
          } else {
            const list = pendingIceRef.current.get(sig.fromUserId) || [];
            list.push(init);
            pendingIceRef.current.set(sig.fromUserId, list);
          }
        }
      } catch {
        // ignore malformed or out-of-order signaling
      }
    },
    [attachLocalTracksToPeer, currentUserId, dispatchSignal, ensurePeerConnection, flushPendingIce]
  );

  // Reconcile WebRTC mesh connections when participants list updates
  const reconcilePeers = useCallback(
    async (meetingCode: string, participants: HtMeetingParticipant[]) => {
      const activeIds = new Set(
        participants.filter((p) => p.active && p.userId !== currentUserId).map((p) => p.userId)
      );

      // Remove stale peers who left
      Array.from(peersRef.current.keys()).forEach((peerId) => {
        if (!activeIds.has(peerId)) {
          const pc = peersRef.current.get(peerId);
          if (pc) {
            try {
              pc.close();
            } catch {
              // ignore
            }
          }
          peersRef.current.delete(peerId);
          remoteMediaStreamsRef.current.delete(peerId);
          setRemoteStreams((prev) => {
            if (!prev[peerId]) return prev;
            const copy = { ...prev };
            delete copy[peerId];
            return copy;
          });
        }
      });

      // Establish WebRTC connection with newly discovered active peers
      for (const peerId of activeIds) {
        const hadExisting = peersRef.current.has(peerId);
        const pc = ensurePeerConnection(peerId, meetingCode);
        if (!pc || hadExisting) continue;

        if (currentUserId < peerId) {
          try {
            attachLocalTracksToPeer(pc);
            if (!pc.getSenders().some((s) => s.track?.kind === 'audio')) {
              pc.addTransceiver('audio', { direction: 'sendrecv' });
            }
            if (!pc.getSenders().some((s) => s.track?.kind === 'video')) {
              pc.addTransceiver('video', { direction: 'sendrecv' });
            }
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await dispatchSignal(meetingCode, peerId, 'OFFER', JSON.stringify(offer));
          } catch {
            // ignore offer generation failure
          }
        }
      }
    },
    [attachLocalTracksToPeer, currentUserId, dispatchSignal, ensurePeerConnection]
  );

  // Open WebSocket + immediate & periodic sync polling when inside an active HT Meet room
  useEffect(() => {
    if (!room || room.status !== 'LIVE') return;
    const token = getAuthToken();
    const meetingCode = room.meetingCode;
    let cancelled = false;

    const syncRoomAndSignals = async () => {
      if (cancelled || !roomRef.current) return;
      try {
        const [roomRes, sigRes] = await Promise.all([
          chatApi.meetings.get(meetingCode),
          chatApi.meetings.pollSignals(meetingCode, lastSignalIdRef.current),
        ]);
        if (cancelled) return;
        if (roomRes.success && roomRes.data) {
          if (roomRes.data.status !== 'LIVE') {
            cleanupActiveSession();
            setRoom(null);
            setBanner({ type: 'info', message: 'Host left or closed — this HT Meet session has ended.' });
            refreshLobby();
            return;
          }
          const amActive = roomRes.data.participants.some((p) => p.userId === currentUserId && p.active);
          if (!amActive) {
            cleanupActiveSession();
            setRoom(null);
            return;
          }
          setRoom(roomRes.data);
          reconcilePeers(meetingCode, roomRes.data.participants || []);
        }
        if (sigRes.success && Array.isArray(sigRes.data)) {
          for (const sig of sigRes.data) {
            await handleIncomingSignal(sig);
          }
        }
      } catch {
        // ignore transient polling failure
      }
    };

    reconcilePeers(meetingCode, room.participants || []);
    syncRoomAndSignals();

    let socket: WebSocket | null = null;
    if (token && typeof WebSocket !== 'undefined') {
      try {
        socket = new WebSocket(getHtMeetWebSocketUrl(meetingCode, token));
        wsRef.current = socket;

        socket.onmessage = (event) => {
          if (cancelled) return;
          try {
            const msg = JSON.parse(event.data as string);
            if (msg.type === 'WEBRTC_SIGNAL') {
              handleIncomingSignal({
                id: msg.id,
                fromUserId: msg.fromUserId,
                signalType: msg.signalType,
                payload: msg.payload,
              });
            } else if (
              (msg.type === 'PARTICIPANT_JOINED' ||
                msg.type === 'PARTICIPANT_LEFT' ||
                msg.type === 'MEDIA_STATE' ||
                msg.type === 'LOCK_TOGGLED') &&
              msg.room
            ) {
              setRoom(msg.room as HtMeetingRoom);
              reconcilePeers(meetingCode, (msg.room as HtMeetingRoom).participants || []);
            } else if (msg.type === 'CHAT_MESSAGE' && msg.message) {
              const chatMsg = msg.message as HtMeetingMessage;
              setRoom((prev) => {
                if (!prev) return prev;
                if (prev.messages.some((m) => m.id === chatMsg.id)) return prev;
                return { ...prev, messages: [...prev.messages, chatMsg] };
              });
            } else if (msg.type === 'MUTE_ALL') {
              if (msg.room) setRoom(msg.room as HtMeetingRoom);
              if (msg.actorId !== currentUserId) {
                localStreamRef.current?.getAudioTracks().forEach((t) => {
                  t.enabled = false;
                });
                setMicMuted(true);
                setBanner({ type: 'info', message: 'Host muted all participants.' });
              }
            } else if (msg.type === 'PARTICIPANT_REMOVED' && msg.targetUserId === currentUserId) {
              cleanupActiveSession();
              setRoom(null);
              setBanner({ type: 'error', message: 'You were removed from the HT Meet session by the host.' });
            } else if (msg.type === 'MEETING_ENDED') {
              cleanupActiveSession();
              setRoom(null);
              setBanner({
                type: 'info',
                message:
                  msg.reason === 'HOST_LEFT'
                    ? 'The host left the meeting — HT Meet has been closed.'
                    : 'This HT Meet session has been permanently closed.',
              });
              refreshLobby();
            }
          } catch {
            // ignore non-JSON WS frames
          }
        };
      } catch {
        // WS fallback handled by interval below
      }
    }

    const syncInterval = setInterval(syncRoomAndSignals, 1500);

    const handleBeforeUnload = () => {
      const current = roomRef.current;
      const authToken = getAuthToken();
      if (!current || current.status !== 'LIVE' || !authToken) return;
      try {
        fetch(`/api/meetings/${encodeURIComponent(current.meetingCode)}/leave`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ closePermanently: current.hostId === currentUserId }),
          keepalive: true,
        });
      } catch {
        // ignore unload errors
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      clearInterval(syncInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (socket) {
        try {
          socket.close();
        } catch {
          // ignore
        }
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
      }
    };
  }, [
    room?.meetingCode,
    room?.status,
    currentUserId,
    reconcilePeers,
    handleIncomingSignal,
    cleanupActiveSession,
    refreshLobby,
  ]);

  const ensureMediaPermissionsForEntry = useCallback(async (): Promise<boolean> => {
    if (hasLiveAudioAndVideo(previewStreamRef.current)) {
      setMicPermission('granted');
      setCamPermission('granted');
      return true;
    }
    const stream = await requestMediaPermissions();
    return hasLiveAudioAndVideo(stream);
  }, [requestMediaPermissions]);

  const activatePreviewStreamForCall = useCallback(() => {
    const activeStream = previewStreamRef.current;
    if (!activeStream) return null;
    previewStreamRef.current = null;
    setPreviewStream(null);
    activeStream.getAudioTracks().forEach((t) => {
      t.enabled = !micMutedRef.current;
    });
    activeStream.getVideoTracks().forEach((t) => {
      t.enabled = !cameraOffRef.current;
    });
    setLocalStream(activeStream);
    localStreamRef.current = activeStream;
    return activeStream;
  }, []);

  const startNewMeeting = async (title?: string, groupId?: string | null) => {
    setBusyAction(true);
    setBanner(null);
    setCreatedInvite(null);
    try {
      const permitted = await ensureMediaPermissionsForEntry();
      if (!permitted) {
        setBanner({
          type: 'error',
          message: 'Please allow both Microphone and Camera permissions before starting HT Meet.',
        });
        return;
      }

      const res = await chatApi.meetings.create({
        title: title?.trim() || 'HT Meet Session',
        groupId: groupId || undefined,
        micMuted,
        cameraOff,
      });
      if (!res.success || !res.data) {
        setBanner({ type: 'error', message: res.error || 'Could not start HT Meet.' });
        return;
      }
      activatePreviewStreamForCall();
      setRoom(res.data);
      setJoinCodeInput(res.data.meetingCode);
    } finally {
      setBusyAction(false);
    }
  };

  const createMeetingLinkOrSchedule = async (params: {
    title?: string;
    groupId?: string | null;
    scheduledFor?: string | null;
    durationMinutes?: number;
    createLinkOnly?: boolean;
  }) => {
    setBusyAction(true);
    setBanner(null);
    try {
      const res = await chatApi.meetings.create({
        title: params.title?.trim() || 'HT Meet Session',
        groupId: params.groupId || undefined,
        scheduledFor: params.scheduledFor || undefined,
        durationMinutes: params.durationMinutes,
        createLinkOnly: params.createLinkOnly ?? !params.scheduledFor,
      });
      if (!res.success || !res.data) {
        setBanner({ type: 'error', message: res.error || 'Could not create HT Meet link.' });
        return null;
      }
      const link = `${window.location.origin}/?meet=${encodeURIComponent(res.data.meetingCode)}`;
      setCreatedInvite({ room: res.data, link });
      setJoinCodeInput(res.data.meetingCode);
      setBanner({
        type: 'success',
        message: params.scheduledFor
          ? `Scheduled HT Meet "${res.data.title}" (${res.data.meetingCode}). Share the meeting link below.`
          : `Created HT Meet invite link "${res.data.title}" (${res.data.meetingCode}).`,
      });
      await refreshLobby();
      return { room: res.data, link };
    } finally {
      setBusyAction(false);
    }
  };

  const joinExistingMeeting = async (code: string) => {
    const clean = code.trim();
    if (!clean) {
      setBanner({ type: 'error', message: 'Enter an HT Meet code (e.g. ht-abc-defg) to join.' });
      return;
    }
    setBusyAction(true);
    setBanner(null);
    try {
      const permitted = await ensureMediaPermissionsForEntry();
      if (!permitted) {
        setBanner({
          type: 'error',
          message: 'Please allow both Microphone and Camera permissions before joining HT Meet.',
        });
        return;
      }

      const res = await chatApi.meetings.join(clean, { micMuted, cameraOff });
      if (!res.success || !res.data) {
        setBanner({ type: 'error', message: res.error || 'Unable to join HT Meet room.' });
        return;
      }
      activatePreviewStreamForCall();
      setCreatedInvite(null);
      setRoom(res.data);
      setJoinCodeInput(res.data.meetingCode);
    } finally {
      setBusyAction(false);
    }
  };

  const leaveCurrentMeeting = async (closePermanently = false) => {
    const current = roomRef.current;
    cleanupActiveSession();
    setRoom(null);
    if (current) {
      await chatApi.meetings.leave(current.meetingCode, closePermanently);
      await refreshLobby();
    }
  };

  const closeMeetingPermanently = async (code: string) => {
    setBusyAction(true);
    try {
      const res = await chatApi.meetings.end(code);
      if (!res.success) {
        setBanner({ type: 'error', message: res.error || 'Failed to permanently close HT Meet.' });
        return false;
      }
      if (roomRef.current?.meetingCode === code) {
        cleanupActiveSession();
        setRoom(null);
      }
      setCreatedInvite((prev) => (prev?.room.meetingCode === code ? null : prev));
      setBanner({ type: 'success', message: `HT Meet ${code} permanently closed.` });
      await refreshLobby();
      return true;
    } finally {
      setBusyAction(false);
    }
  };

  const endMeetingForAll = async () => {
    const current = roomRef.current;
    if (!current) return;
    await closeMeetingPermanently(current.meetingCode);
  };

  const acquireSingleTrack = async (kind: 'audio' | 'video'): Promise<MediaStreamTrack | null> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null;
    try {
      const s = await navigator.mediaDevices.getUserMedia(
        kind === 'audio'
          ? { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }
          : { audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }
      );
      const track = (kind === 'audio' ? s.getAudioTracks() : s.getVideoTracks())[0] || null;
      if (kind === 'audio') setMicPermission(track ? 'granted' : 'denied');
      else setCamPermission(track ? 'granted' : 'denied');
      return track;
    } catch {
      if (kind === 'audio') setMicPermission('denied');
      else setCamPermission('denied');
      return null;
    }
  };

  const toggleMic = async () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);

    const targetStream = roomRef.current ? localStreamRef.current : previewStreamRef.current;
    const hasLiveMic = Boolean(targetStream?.getAudioTracks().some((t) => t.readyState === 'live'));

    if (!nextMuted && !hasLiveMic) {
      const track = await acquireSingleTrack('audio');
      if (track) {
        track.enabled = true;
        const base = targetStream || new MediaStream();
        base.getAudioTracks().forEach((old) => {
          base.removeTrack(old);
          try {
            old.stop();
          } catch {
            // ignore
          }
        });
        base.addTrack(track);
        const updated = new MediaStream(base.getTracks());
        if (roomRef.current) {
          localStreamRef.current = updated;
          setLocalStream(updated);
          for (const [peerId, pc] of peersRef.current.entries()) {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'audio');
            if (sender) {
              await sender.replaceTrack(track);
            } else {
              pc.addTrack(track, updated);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await dispatchSignal(roomRef.current.meetingCode, peerId, 'OFFER', JSON.stringify(offer));
            }
          }
        } else {
          previewStreamRef.current = updated;
          setPreviewStream(updated);
        }
      }
    } else if (targetStream) {
      targetStream.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }

    if (roomRef.current) {
      const res = await chatApi.meetings.updateState(roomRef.current.meetingCode, { micMuted: nextMuted });
      if (res.success && res.data) setRoom(res.data);
    }
  };

  const toggleCam = async () => {
    const nextOff = !cameraOff;
    setCameraOff(nextOff);

    const targetStream = roomRef.current ? localStreamRef.current : previewStreamRef.current;
    const hasLiveCam = Boolean(targetStream?.getVideoTracks().some((t) => t.readyState === 'live'));

    if (!nextOff && !hasLiveCam) {
      const track = await acquireSingleTrack('video');
      if (track) {
        track.enabled = true;
        const base = targetStream || new MediaStream();
        base.getVideoTracks().forEach((old) => {
          base.removeTrack(old);
          try {
            old.stop();
          } catch {
            // ignore
          }
        });
        base.addTrack(track);
        const updated = new MediaStream(base.getTracks());
        if (roomRef.current) {
          localStreamRef.current = updated;
          setLocalStream(updated);
          for (const [peerId, pc] of peersRef.current.entries()) {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
            if (sender && !screenStreamRef.current) {
              await sender.replaceTrack(track);
            } else if (!sender) {
              pc.addTrack(track, updated);
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await dispatchSignal(roomRef.current.meetingCode, peerId, 'OFFER', JSON.stringify(offer));
            }
          }
        } else {
          previewStreamRef.current = updated;
          setPreviewStream(updated);
        }
      }
    } else if (targetStream) {
      targetStream.getVideoTracks().forEach((t) => {
        t.enabled = !nextOff;
      });
    }

    if (roomRef.current) {
      const res = await chatApi.meetings.updateState(roomRef.current.meetingCode, { cameraOff: nextOff });
      if (res.success && res.data) setRoom(res.data);
    }
  };

  const stopScreenShare = useCallback(async () => {
    stopMediaTracks(screenStreamRef.current);
    setScreenStream(null);
    screenStreamRef.current = null;
    setScreenSharing(false);

    const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
    peersRef.current.forEach((pc) => {
      const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (videoSender) {
        videoSender.replaceTrack(camTrack).catch(() => {});
      }
    });

    if (roomRef.current) {
      const res = await chatApi.meetings.updateState(roomRef.current.meetingCode, { screenSharing: false });
      if (res.success && res.data) setRoom(res.data);
    }
  }, []);

  const toggleScreenShare = async () => {
    if (screenSharing) {
      await stopScreenShare();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      setBanner({ type: 'error', message: 'Screen sharing is not supported in this browser.' });
      return;
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = display.getVideoTracks()[0];
      if (!screenTrack) return;

      screenTrack.onended = () => {
        stopScreenShare();
      };

      setScreenStream(display);
      screenStreamRef.current = display;
      setScreenSharing(true);

      for (const [peerId, pc] of peersRef.current.entries()) {
        const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(screenTrack);
        } else if (roomRef.current) {
          pc.addTrack(screenTrack, display);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await dispatchSignal(roomRef.current.meetingCode, peerId, 'OFFER', JSON.stringify(offer));
        }
      }

      if (roomRef.current) {
        const res = await chatApi.meetings.updateState(roomRef.current.meetingCode, { screenSharing: true });
        if (res.success && res.data) setRoom(res.data);
      }
    } catch {
      // user canceled screen picker
    }
  };

  const toggleHandRaise = async () => {
    const next = !handRaised;
    setHandRaised(next);
    if (roomRef.current) {
      const res = await chatApi.meetings.updateState(roomRef.current.meetingCode, { handRaised: next });
      if (res.success && res.data) setRoom(res.data);
    }
  };

  const sendMeetingChat = async (content: string) => {
    if (!roomRef.current || !content.trim()) return;
    const res = await chatApi.meetings.sendChat(roomRef.current.meetingCode, content.trim());
    if (res.success && res.data) {
      const savedMsg = res.data;
      setRoom((prev) => {
        if (!prev) return prev;
        if (prev.messages.some((m) => m.id === savedMsg.id)) return prev;
        return { ...prev, messages: [...prev.messages, savedMsg] };
      });
    }
  };

  const muteAll = async () => {
    if (!roomRef.current) return;
    const res = await chatApi.meetings.muteAllParticipants(roomRef.current.meetingCode);
    if (res.success && res.data) setRoom(res.data);
  };

  const toggleLock = async () => {
    if (!roomRef.current) return;
    const res = await chatApi.meetings.toggleLock(roomRef.current.meetingCode, !roomRef.current.locked);
    if (res.success && res.data) setRoom(res.data);
  };

  const kickParticipant = async (targetUserId: string) => {
    if (!roomRef.current) return;
    const res = await chatApi.meetings.kickParticipant(roomRef.current.meetingCode, targetUserId);
    if (res.success && res.data) setRoom(res.data);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupActiveSession();
      stopMediaTracks(previewStreamRef.current);
    };
  }, [cleanupActiveSession]);

  return {
    liveMeetings,
    room,
    joinCodeInput,
    setJoinCodeInput,
    createTitleInput,
    setCreateTitleInput,
    createdInvite,
    setCreatedInvite,
    busyAction,
    banner,
    setBanner,
    mediaNotice,
    micPermission,
    camPermission,
    hasMediaPermissions: micPermission === 'granted' && camPermission === 'granted',
    requestMediaPermissions,
    previewStream,
    localStream,
    screenStream,
    remoteStreams,
    micMuted,
    cameraOff,
    screenSharing,
    handRaised,
    durationSeconds,
    defaultGroupId,
    refreshLobby,
    startNewMeeting,
    createMeetingLinkOrSchedule,
    joinExistingMeeting,
    leaveCurrentMeeting,
    closeMeetingPermanently,
    endMeetingForAll,
    toggleMic,
    toggleCam,
    toggleScreenShare,
    toggleHandRaise,
    sendMeetingChat,
    muteAll,
    toggleLock,
    kickParticipant,
  };
}
