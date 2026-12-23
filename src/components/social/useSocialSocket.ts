import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocialIdToken } from '../../lib/firebase';
import type {
  ActiveCallState,
  IncomingCall,
  SocialMessage,
  SocialNotification,
} from './types';

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];
  const turnUrl = import.meta.env.VITE_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl,
      username: import.meta.env.VITE_TURN_USERNAME || undefined,
      credential: import.meta.env.VITE_TURN_CREDENTIAL || undefined,
    });
  }
  return servers;
}

interface UseSocialSocketOptions {
  enabled: boolean;
  onMessage?: (msg: SocialMessage) => void;
  onMessageDeleted?: (conversationId: number, messageId: number) => void;
  onNotification?: (notif: SocialNotification) => void;
  onGroupUpdated?: (conversationId: number) => void;
}

export function useSocialSocket({
  enabled,
  onMessage,
  onMessageDeleted,
  onNotification,
  onGroupUpdated,
}: UseSocialSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const peersRef = useRef<Map<number, RTCPeerConnection>>(new Map());
  const activeCallRef = useRef<ActiveCallState | null>(null);
  const callbacksRef = useRef({ onMessage, onMessageDeleted, onNotification, onGroupUpdated });
  callbacksRef.current = { onMessage, onMessageDeleted, onNotification, onGroupUpdated };

  const [onlineUserIds, setOnlineUserIds] = useState<Set<number>>(new Set());
  const [typingByConv, setTypingByConv] = useState<Map<number, Set<number>>>(new Map());
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);

  activeCallRef.current = activeCall;

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const closeAllPeers = useCallback(() => {
    for (const pc of peersRef.current.values()) {
      pc.close();
    }
    peersRef.current.clear();
  }, []);

  const cleanupCall = useCallback(() => {
    const current = activeCallRef.current;
    if (current?.localStream) {
      current.localStream.getTracks().forEach((t) => t.stop());
    }
    closeAllPeers();
    setActiveCall(null);
  }, [closeAllPeers]);

  const createPeerConnection = useCallback(
    (convId: number, remoteUserId: number, remoteDisplayName: string, stream: MediaStream) => {
      const existing = peersRef.current.get(remoteUserId);
      if (existing) existing.close();

      const pc = new RTCPeerConnection({ iceServers: buildIceServers() });
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'webrtc:ice',
            conversationId: convId,
            targetUserId: remoteUserId,
            data: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        if (!remoteStream) return;
        setActiveCall((prev) => {
          if (!prev || prev.conversationId !== convId) return prev;
          const exists = prev.remotePeers.some((p) => p.userId === remoteUserId);
          return {
            ...prev,
            status: 'connected',
            remotePeers: exists
              ? prev.remotePeers.map((p) =>
                  p.userId === remoteUserId ? { ...p, stream: remoteStream } : p,
                )
              : [
                  ...prev.remotePeers,
                  { userId: remoteUserId, displayName: remoteDisplayName, stream: remoteStream },
                ],
          };
        });
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setActiveCall((prev) =>
            prev && prev.conversationId === convId ? { ...prev, status: 'connected' } : prev,
          );
        }
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          peersRef.current.delete(remoteUserId);
        }
      };

      peersRef.current.set(remoteUserId, pc);
      return pc;
    },
    [sendWs],
  );

  const acquireMedia = async (mode: 'audio' | 'video'): Promise<MediaStream> => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Your browser does not support camera/microphone calling.');
    }
    return navigator.mediaDevices.getUserMedia({
      audio: true,
      video: mode === 'video',
    });
  };

  const startCall = useCallback(
    async (conversationId: number, roomName: string, mode: 'audio' | 'video', isGroup: boolean) => {
      try {
        const stream = await acquireMedia(mode);
        setActiveCall({
          conversationId,
          roomName,
          mode,
          isGroup,
          status: 'calling',
          localStream: stream,
          remotePeers: [],
          muted: false,
          cameraOff: mode === 'audio',
          error: null,
        });
        sendWs({ type: 'call:invite', conversationId, mode, isGroup, roomName });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Microphone/camera permission denied.';
        setActiveCall({
          conversationId,
          roomName,
          mode,
          isGroup,
          status: 'calling',
          localStream: null,
          remotePeers: [],
          muted: false,
          cameraOff: mode === 'audio',
          error: message,
        });
      }
    },
    [sendWs],
  );

  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall) return;
    const call = incomingCall;
    setIncomingCall(null);
    try {
      const stream = await acquireMedia(call.mode);
      setActiveCall({
        conversationId: call.conversationId,
        roomName: call.roomName,
        mode: call.mode,
        isGroup: call.isGroup,
        status: 'connected',
        localStream: stream,
        remotePeers: [],
        muted: false,
        cameraOff: call.mode === 'audio',
        error: null,
      });
      sendWs({ type: 'call:accept', conversationId: call.conversationId });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to access microphone/camera.';
      setActiveCall({
        conversationId: call.conversationId,
        roomName: call.roomName,
        mode: call.mode,
        isGroup: call.isGroup,
        status: 'calling',
        localStream: null,
        remotePeers: [],
        muted: false,
        cameraOff: call.mode === 'audio',
        error: message,
      });
    }
  }, [incomingCall, sendWs]);

  const rejectIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    sendWs({ type: 'call:reject', conversationId: incomingCall.conversationId });
    setIncomingCall(null);
  }, [incomingCall, sendWs]);

  const endCall = useCallback(() => {
    const current = activeCallRef.current;
    if (current) {
      sendWs({ type: 'call:leave', conversationId: current.conversationId });
    }
    cleanupCall();
  }, [cleanupCall, sendWs]);

  const toggleMute = useCallback(() => {
    setActiveCall((prev) => {
      if (!prev?.localStream) return prev;
      const nextMuted = !prev.muted;
      prev.localStream.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setActiveCall((prev) => {
      if (!prev?.localStream) return prev;
      const nextOff = !prev.cameraOff;
      prev.localStream.getVideoTracks().forEach((t) => {
        t.enabled = !nextOff;
      });
      return { ...prev, cameraOff: nextOff };
    });
  }, []);

  const sendTyping = useCallback(
    (conversationId: number, isTyping: boolean) => {
      sendWs({ type: 'typing', conversationId, isTyping });
    },
    [sendWs],
  );

  useEffect(() => {
    if (!enabled) {
      wsRef.current?.close();
      wsRef.current = null;
      cleanupCall();
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | undefined;

    const connect = async () => {
      try {
        const token = await getSocialIdToken();
        if (cancelled) return;
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'auth', token }));
        };

        ws.onmessage = async (event) => {
          let data: Record<string, unknown>;
          try {
            data = JSON.parse(String(event.data)) as Record<string, unknown>;
          } catch {
            return;
          }
          const type = String(data.type || '');

          if (type === 'auth:ok') {
            const ids = Array.isArray(data.onlineUserIds) ? (data.onlineUserIds as number[]) : [];
            setOnlineUserIds(new Set(ids));
            return;
          }

          if (type === 'presence:update') {
            const uid = Number(data.userId);
            const online = Boolean(data.online);
            setOnlineUserIds((prev) => {
              const next = new Set(prev);
              if (online) next.add(uid);
              else next.delete(uid);
              return next;
            });
            return;
          }

          if (type === 'message:new' && data.message) {
            callbacksRef.current.onMessage?.(data.message as SocialMessage);
            return;
          }

          if (type === 'message:delete') {
            callbacksRef.current.onMessageDeleted?.(
              Number(data.conversationId),
              Number(data.messageId),
            );
            return;
          }

          if (type === 'notification:new' && data.notification) {
            callbacksRef.current.onNotification?.(data.notification as SocialNotification);
            return;
          }

          if (type === 'group:updated') {
            callbacksRef.current.onGroupUpdated?.(Number(data.conversationId));
            return;
          }

          if (type === 'typing') {
            const convId = Number(data.conversationId);
            const uid = Number(data.userId);
            const isTyping = Boolean(data.isTyping);
            setTypingByConv((prev) => {
              const next = new Map(prev);
              const set = new Set(next.get(convId) ?? []);
              if (isTyping) set.add(uid);
              else set.delete(uid);
              next.set(convId, set);
              return next;
            });
            return;
          }

          if (type === 'call:incoming') {
            if (!activeCallRef.current) {
              setIncomingCall({
                conversationId: Number(data.conversationId),
                mode: data.mode === 'video' ? 'video' : 'audio',
                fromUser: data.fromUser as IncomingCall['fromUser'],
                isGroup: Boolean(data.isGroup),
                roomName: String(data.roomName || 'Call'),
              });
            }
            return;
          }

          if (type === 'call:rejected') {
            const convId = Number(data.conversationId);
            if (
              activeCallRef.current?.conversationId === convId &&
              !activeCallRef.current.isGroup
            ) {
              cleanupCall();
            }
            return;
          }

          if (type === 'call:peer-joined') {
            const convId = Number(data.conversationId);
            const peerId = Number(data.userId);
            const peerName = String(data.displayName || 'Participant');
            const current = activeCallRef.current;
            if (!current || current.conversationId !== convId || !current.localStream) return;

            const pc = createPeerConnection(convId, peerId, peerName, current.localStream);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendWs({
              type: 'webrtc:offer',
              conversationId: convId,
              targetUserId: peerId,
              data: offer,
            });
            return;
          }

          if (type === 'call:peer-left') {
            const convId = Number(data.conversationId);
            const peerId = Number(data.userId);
            const pc = peersRef.current.get(peerId);
            if (pc) {
              pc.close();
              peersRef.current.delete(peerId);
            }
            setActiveCall((prev) => {
              if (!prev || prev.conversationId !== convId) return prev;
              const remaining = prev.remotePeers.filter((p) => p.userId !== peerId);
              if (!prev.isGroup && remaining.length === 0) {
                prev.localStream?.getTracks().forEach((t) => t.stop());
                return null;
              }
              return { ...prev, remotePeers: remaining };
            });
            return;
          }

          if (type === 'webrtc:offer') {
            const convId = Number(data.conversationId);
            const fromId = Number(data.fromUserId);
            const fromName = String(data.fromDisplayName || 'Participant');
            const current = activeCallRef.current;
            if (!current || current.conversationId !== convId || !current.localStream) return;

            const pc = createPeerConnection(convId, fromId, fromName, current.localStream);
            await pc.setRemoteDescription(new RTCSessionDescription(data.data as RTCSessionDescriptionInit));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendWs({
              type: 'webrtc:answer',
              conversationId: convId,
              targetUserId: fromId,
              data: answer,
            });
            return;
          }

          if (type === 'webrtc:answer') {
            const fromId = Number(data.fromUserId);
            const pc = peersRef.current.get(fromId);
            if (pc) {
              await pc.setRemoteDescription(new RTCSessionDescription(data.data as RTCSessionDescriptionInit));
            }
            return;
          }

          if (type === 'webrtc:ice') {
            const fromId = Number(data.fromUserId);
            const pc = peersRef.current.get(fromId);
            if (pc && data.data) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(data.data as RTCIceCandidateInit));
              } catch {
                // ignore stale candidate
              }
            }
          }
        };

        ws.onclose = () => {
          if (!cancelled) {
            reconnectTimer = window.setTimeout(() => void connect(), 4000);
          }
        };
      } catch {
        if (!cancelled) {
          reconnectTimer = window.setTimeout(() => void connect(), 5000);
        }
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
      cleanupCall();
    };
  }, [enabled, cleanupCall, createPeerConnection, sendWs]);

  return {
    onlineUserIds,
    typingByConv,
    incomingCall,
    activeCall,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleCamera,
    sendTyping,
  };
}
