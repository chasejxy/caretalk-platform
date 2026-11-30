
import { useCallback, useEffect, useRef, useState } from "react";
import { socket } from "../services/socket";

const rtcConfiguration: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" }
  ]
};

export function useWebRTC() {
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<string | null>(null);

  const candidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const [remoteStream, setRemoteStream] =
    useState<MediaStream | null>(null);

  const [connectionState, setConnectionState] =
    useState<RTCPeerConnectionState>("new");

  const generationRef = useRef(0);

  const setMicrophoneEnabled = useCallback(
    (enabled: boolean) => {
      localStreamRef.current
        ?.getAudioTracks()
        .forEach(track => {
          track.enabled = enabled;
        });
    },
    []
  );

  const closeConnection = useCallback(() => {
    generationRef.current++;

    setMicrophoneEnabled(false);

    const peer = peerRef.current;

    if (peer) {
      peer.ontrack = null;
      peer.onicecandidate = null;
      peer.onconnectionstatechange = null;
      peer.close();
    }

    localStreamRef.current
      ?.getTracks()
      .forEach(track => track.stop());

    peerRef.current = null;
    localStreamRef.current = null;
    sessionRef.current = null;
    candidatesRef.current = [];

    setRemoteStream(null);
    setConnectionState("new");
  }, [setMicrophoneEnabled]);

  const createPeerConnection = useCallback(
    async (sessionId: string) => {
      if (
        peerRef.current &&
        sessionRef.current === sessionId
      ) {
        return peerRef.current;
      }

      closeConnection();

      const generation = generationRef.current;

      const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
          channelCount: 1
      },
      video: false
      });

      if (generation !== generationRef.current) {
        stream.getTracks().forEach(track => track.stop());
        throw new Error("Connection cancelled");
      }

      // Never transmit audio by default.
      stream.getAudioTracks().forEach(track => {
        track.enabled = false;
      });

      localStreamRef.current = stream;

      const peer =
        new RTCPeerConnection(rtcConfiguration);

      peerRef.current = peer;
      sessionRef.current = sessionId;

      stream.getTracks().forEach(track => {
        peer.addTrack(track, stream);
      });

      peer.onicecandidate = event => {
        if (event.candidate && socket.connected) {
          socket.emit("webrtc:ice-candidate", {
            sessionId,
            signal: event.candidate.toJSON()
          });
        }
      };

      peer.ontrack = event => {
        if (peerRef.current !== peer) return;

        setRemoteStream(
          event.streams[0] ??
          new MediaStream([event.track])
        );
      };

      peer.onconnectionstatechange = () => {
        if (peerRef.current !== peer) return;

        setConnectionState(peer.connectionState);

        if (peer.connectionState !== "connected") {
          setMicrophoneEnabled(false);
        }
      };

      return peer;
    },
    [closeConnection, setMicrophoneEnabled]
  );

  const flushCandidates = useCallback(
    async (peer: RTCPeerConnection) => {
      const candidates = candidatesRef.current;
      candidatesRef.current = [];

      for (const candidate of candidates) {
        await peer.addIceCandidate(candidate);
      }
    },
    []
  );

  const createOffer = useCallback(
    async (sessionId: string) => {
      const peer =
        await createPeerConnection(sessionId);

      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);

      if (
        peerRef.current !== peer ||
        !socket.connected
      ) return;

      socket.emit("webrtc:offer", {
        sessionId,
        signal: peer.localDescription?.toJSON()
      });
    },
    [createPeerConnection]
  );

  const handleOffer = useCallback(
    async (
      sessionId: string,
      offer: RTCSessionDescriptionInit
    ) => {
      const peer =
        await createPeerConnection(sessionId);

      await peer.setRemoteDescription(offer);
      await flushCandidates(peer);

      const answer = await peer.createAnswer();

      await peer.setLocalDescription(answer);

      if (
        peerRef.current !== peer ||
        !socket.connected
      ) return;

      socket.emit("webrtc:answer", {
        sessionId,
        signal: peer.localDescription?.toJSON()
      });
    },
    [createPeerConnection, flushCandidates]
  );

  const handleAnswer = useCallback(
    async (
      sessionId: string,
      answer: RTCSessionDescriptionInit
    ) => {
      const peer = peerRef.current;

      if (
        !peer ||
        sessionRef.current !== sessionId
      ) return;

      await peer.setRemoteDescription(answer);
      await flushCandidates(peer);
    },
    [flushCandidates]
  );

  const handleIceCandidate = useCallback(
    async (
      sessionId: string,
      candidate: RTCIceCandidateInit
    ) => {
      const peer = peerRef.current;

      if (
        !peer ||
        sessionRef.current !== sessionId
      ) return;

      if (!peer.remoteDescription) {
        candidatesRef.current.push(candidate);
        return;
      }

      await peer.addIceCandidate(candidate);
    },
    []
  );

  useEffect(() => {
    return () => closeConnection();
  }, [closeConnection]);

  return {
    remoteStream,
    connectionState,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    setMicrophoneEnabled,
    closeConnection
  };
}
