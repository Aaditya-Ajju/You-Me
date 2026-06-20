import { useRef, useCallback, useEffect, useState } from 'react';
import { getSocket } from '../socket/socket';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const useWebRTC = (roomId, currentUserId) => {
  const pcsRef = useRef({});       // { oderId: RTCPeerConnection }
  const streamRef = useRef(null);
  const audioElsRef = useRef({});
  const [peerStatus, setPeerStatus] = useState({});

  const getOrCreateStream = useCallback(async () => {
    if (streamRef.current) return streamRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      stream.getAudioTracks().forEach((t) => { t.enabled = false; });
      streamRef.current = stream;
      console.log('[Voice] Mic acquired');
      return stream;
    } catch (err) {
      console.error('[Voice] Mic error:', err.message);
      return null;
    }
  }, []);

  const playRemoteStream = useCallback((userId, remoteStream) => {
    console.log('[Voice] Playing audio from', userId);
    let audio = audioElsRef.current[userId];
    if (!audio) {
      audio = new Audio();
      audio.autoplay = true;
      audioElsRef.current[userId] = audio;
    }
    audio.srcObject = remoteStream;
    audio.play().catch(() => {});
  }, []);

  const destroyPeer = useCallback((uid) => {
    if (pcsRef.current[uid]) {
      pcsRef.current[uid].close();
      delete pcsRef.current[uid];
    }
    if (audioElsRef.current[uid]) {
      audioElsRef.current[uid].srcObject = null;
      delete audioElsRef.current[uid];
    }
    setPeerStatus((p) => { const n = { ...p }; delete n[uid]; return n; });
  }, []);

  // Create an RTCPeerConnection to a target user and handle ICE + tracks
  const buildConnection = useCallback(async (targetUserId) => {
    destroyPeer(targetUserId);
    setPeerStatus((p) => ({ ...p, [targetUserId]: 'connecting' }));

    const stream = await getOrCreateStream();
    if (!stream) {
      console.error('[Voice] No mic stream');
      return null;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcsRef.current[targetUserId] = pc;

    // Add local audio tracks
    stream.getTracks().forEach((track) => {
      pc.addTrack(track, stream);
    });

    // Receive remote audio
    pc.ontrack = (event) => {
      console.log('[Voice] Got remote track from', targetUserId);
      setPeerStatus((p) => ({ ...p, [targetUserId]: 'streaming' }));
      if (event.streams[0]) {
        playRemoteStream(targetUserId, event.streams[0]);
      }
    };

    // Send ICE candidates via socket
    const socket = getSocket();
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket?.emit('webrtc:ice-candidate', {
          roomId,
          targetUserId,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log('[Voice] Connection to', targetUserId, ':', state);
      if (state === 'connected') {
        setPeerStatus((p) => ({ ...p, [targetUserId]: 'connected' }));
      } else if (state === 'failed') {
        // Auto-reconnect — destroy stale peer and re-announce
        console.log('[Voice] Connection failed, will re-announce');
        destroyPeer(targetUserId);
        const s = getSocket();
        if (s) s.emit('webrtc:ready', { roomId });
      } else if (state === 'disconnected') {
        setPeerStatus((p) => ({ ...p, [targetUserId]: 'reconnecting' }));
      }
    };

    return pc;
  }, [roomId, getOrCreateStream, playRemoteStream, destroyPeer]);

  // Socket signaling
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !currentUserId) return;

    // Another seated user says "I'm ready" → I create offer and call them
    const onReady = async ({ userId }) => {
      if (userId === currentUserId) return;
      console.log('[Voice] User ready:', userId, '→ creating offer');

      const pc = await buildConnection(userId);
      if (!pc) return;

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:offer', {
          roomId,
          targetUserId: userId,
          offer: pc.localDescription,
        });
      } catch (err) {
        console.error('[Voice] Offer error:', err);
      }
    };

    // I receive an offer → create answer
    const onOffer = async ({ fromUserId, offer }) => {
      console.log('[Voice] Got offer from', fromUserId);

      const pc = await buildConnection(fromUserId);
      if (!pc) return;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          roomId,
          targetUserId: fromUserId,
          answer: pc.localDescription,
        });
      } catch (err) {
        console.error('[Voice] Answer error:', err);
      }
    };

    // I receive an answer
    const onAnswer = async ({ fromUserId, answer }) => {
      console.log('[Voice] Got answer from', fromUserId);
      const pc = pcsRef.current[fromUserId];
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.error('[Voice] Set answer error:', err);
        }
      }
    };

    // ICE candidate
    const onIce = async ({ fromUserId, candidate }) => {
      const pc = pcsRef.current[fromUserId];
      if (pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('[Voice] ICE error:', err);
        }
      }
    };

    socket.on('webrtc:ready', onReady);
    socket.on('webrtc:offer', onOffer);
    socket.on('webrtc:answer', onAnswer);
    socket.on('webrtc:ice-candidate', onIce);

    return () => {
      socket.off('webrtc:ready', onReady);
      socket.off('webrtc:offer', onOffer);
      socket.off('webrtc:answer', onAnswer);
      socket.off('webrtc:ice-candidate', onIce);
    };
  }, [currentUserId, roomId, buildConnection]);

  const announceReady = useCallback(() => {
    const socket = getSocket();
    if (socket) {
      console.log('[Voice] Announcing ready');
      socket.emit('webrtc:ready', { roomId });
    }
  }, [roomId]);

  const setMuted = useCallback((muted) => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => { t.enabled = !muted; });
      console.log('[Voice] Mic', muted ? 'OFF' : 'ON');
    }
  }, []);

  const testMic = useCallback(async () => {
    const stream = await getOrCreateStream();
    if (!stream) return null;
    stream.getAudioTracks().forEach((t) => { t.enabled = true; });
    const audio = new Audio();
    audio.srcObject = stream;
    audio.play().catch(() => {});
    return () => {
      audio.srcObject = null;
      stream.getAudioTracks().forEach((t) => { t.enabled = false; });
    };
  }, [getOrCreateStream]);

  const cleanup = useCallback(() => {
    Object.keys(pcsRef.current).forEach(destroyPeer);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setPeerStatus({});
  }, [destroyPeer]);

  return { setMuted, cleanup, testMic, peerStatus, announceReady };
};

export default useWebRTC;
