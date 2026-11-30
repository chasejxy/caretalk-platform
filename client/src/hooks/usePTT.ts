
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import { socket } from "../services/socket";
import { useWebRTC } from "./useWebRTC";

import type {
  PttState,
  PttGranted,
  PttDenied,
  PttEnded,
  PttStatus,
  WebRTCSignal
} from "../types/ptt";

const denialMessages: Record<string, string> = {
  INVALID_TARGET: "Invalid staff member.",
  TARGET_UNAVAILABLE: "This colleague is unavailable.",
  SENDER_UNAVAILABLE: "You are currently unavailable.",
  FLOOR_BUSY: "Your colleague is speaking.",
  USER_BUSY: "A participant is in another conversation."
};

export function usePTT(
  staffId: string,
  registered: boolean
) {
  const {
    remoteStream,
    connectionState,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    setMicrophoneEnabled,
    closeConnection
  } = useWebRTC();

  const [state, setState] =
    useState<PttState | null>(null);

  const [holding, setHolding] = useState(false);
  const [error, setError] = useState("");

  const stateRef = useRef<PttState | null>(null);
  const holdingRef = useRef(false);

  const pendingRequestRef =
    useRef<string | null>(null);

  const negotiatedSessionRef =
    useRef<string | null>(null);

  const signalQueueRef =
    useRef<Promise<void>>(Promise.resolve());

  const earlyCandidatesRef =
    useRef<RTCIceCandidateInit[]>([]);

  const reset = useCallback(() => {
    holdingRef.current = false;
    pendingRequestRef.current = null;
    negotiatedSessionRef.current = null;
    stateRef.current = null;
    earlyCandidatesRef.current = [];

    setHolding(false);
    setState(null);

    closeConnection();
  }, [closeConnection]);

  const endConversation = useCallback(() => {
    const sessionId = stateRef.current?.sessionId;

    if (sessionId && socket.connected) {
      socket.emit("ptt:end", { sessionId });
    }

    reset();
  }, [reset]);

  const startTalking = useCallback(
    (targetId: string) => {
      if (
        !registered ||
        !socket.connected ||
        holdingRef.current ||
        pendingRequestRef.current
      ) {
        return;
      }

      setError("");

      const requestId = crypto.randomUUID();

      holdingRef.current = true;
      pendingRequestRef.current = requestId;

      setHolding(true);

      socket.emit("ptt:request", {
        targetId,
        requestId
      });
    },
    [registered]
  );

  const stopTalking = useCallback(() => {
    holdingRef.current = false;

    setHolding(false);

    // Mute immediately without waiting for the server.
    setMicrophoneEnabled(false);

    const currentState = stateRef.current;

    if (
      currentState?.speakerId === staffId &&
      socket.connected
    ) {
      socket.emit("ptt:release", {
        sessionId: currentState.sessionId
      });
    }
  }, [staffId, setMicrophoneEnabled]);

  useEffect(() => {
    if (!registered) {
      reset();
      return;
    }

    let active = true;

    function enqueue(
      sessionId: string,
      operation: () => Promise<void>
    ) {
      signalQueueRef.current =
        signalQueueRef.current
          .then(async () => {
            if (
              !active ||
              stateRef.current?.sessionId !== sessionId
            ) {
              return;
            }

            await operation();
          })
          .catch(err => {
            if (
              !active ||
              stateRef.current?.sessionId !== sessionId
            ) {
              return;
            }

            setError(
              err instanceof Error
                ? err.message
                : "WebRTC connection failed."
            );

            endConversation();
          });
    }

    const onGranted = (data: PttGranted) => {
      if (
        pendingRequestRef.current !== data.requestId
      ) {
        if (socket.connected) {
          socket.emit("ptt:release", {
            sessionId: data.sessionId
          });
        }
        return;
      }

      pendingRequestRef.current = null;

      stateRef.current = data;
      setState(data);

      // The button may have been released while
      // waiting for the server response.
      if (!holdingRef.current) {
        socket.emit("ptt:release", {
          sessionId: data.sessionId
        });
        return;
      }

      if (
        negotiatedSessionRef.current !== data.sessionId
      ) {
        negotiatedSessionRef.current = data.sessionId;

        enqueue(data.sessionId, async () => {
          await createOffer(data.sessionId);
        });
      }
    };

    const onDenied = (data: PttDenied) => {
      if (
        pendingRequestRef.current !== data.requestId
      ) {
        return;
      }

      pendingRequestRef.current = null;
      holdingRef.current = false;

      setHolding(false);
      setMicrophoneEnabled(false);

      setError(
        denialMessages[data.reason] ??
        "Unable to start conversation."
      );
    };

    const onState = (data: PttState) => {
      if (!data.participants.includes(staffId)) {
        return;
      }

      if (
        stateRef.current &&
        stateRef.current.sessionId !== data.sessionId
      ) {
        closeConnection();
        negotiatedSessionRef.current = null;
        earlyCandidatesRef.current = [];
      }

      stateRef.current = data;
      setState(data);

      if (data.speakerId !== staffId) {
        setMicrophoneEnabled(false);
      }
    };

    const onEnded = (data: PttEnded) => {
      if (
        stateRef.current?.sessionId !== data.sessionId
      ) {
        return;
      }

      reset();

      if (data.reason === "TALK_TIMEOUT") {
        setError("Maximum speaking time reached.");
      }
    };

    const onOffer = (
      data: WebRTCSignal<RTCSessionDescriptionInit>
    ) => {
      if (
        stateRef.current?.sessionId !== data.sessionId
      ) {
        return;
      }

      negotiatedSessionRef.current = data.sessionId;

      enqueue(data.sessionId, async () => {
        await handleOffer(
          data.sessionId,
          data.signal
        );

        const candidates = earlyCandidatesRef.current;
        earlyCandidatesRef.current = [];

        for (const candidate of candidates) {
          await handleIceCandidate(
            data.sessionId,
            candidate
          );
        }
      });
    };

    const onAnswer = (
      data: WebRTCSignal<RTCSessionDescriptionInit>
    ) => {
      enqueue(data.sessionId, async () => {
        await handleAnswer(
          data.sessionId,
          data.signal
        );
      });
    };

    const onIceCandidate = (
      data: WebRTCSignal<RTCIceCandidateInit>
    ) => {
      if (
        stateRef.current?.sessionId !== data.sessionId
      ) {
        return;
      }

      if (
        negotiatedSessionRef.current !== data.sessionId
      ) {
        earlyCandidatesRef.current.push(data.signal);
        return;
      }

      enqueue(data.sessionId, async () => {
        await handleIceCandidate(
          data.sessionId,
          data.signal
        );
      });
    };

    socket.on("ptt:granted", onGranted);
    socket.on("ptt:denied", onDenied);
    socket.on("ptt:state", onState);
    socket.on("ptt:ended", onEnded);

    socket.on("webrtc:offer", onOffer);
    socket.on("webrtc:answer", onAnswer);
    socket.on("webrtc:ice-candidate", onIceCandidate);

    socket.on("disconnect", reset);

    return () => {
      active = false;

      socket.off("ptt:granted", onGranted);
      socket.off("ptt:denied", onDenied);
      socket.off("ptt:state", onState);
      socket.off("ptt:ended", onEnded);

      socket.off("webrtc:offer", onOffer);
      socket.off("webrtc:answer", onAnswer);
      socket.off("webrtc:ice-candidate", onIceCandidate);

      socket.off("disconnect", reset);

      endConversation();
    };
  }, [
    staffId,
    registered,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    setMicrophoneEnabled,
    closeConnection,
    endConversation,
    reset
  ]);

  useEffect(() => {
    const canTransmit =
      registered &&
      holding &&
      holdingRef.current &&
      state?.speakerId === staffId &&
      connectionState === "connected" &&
      socket.connected;

    setMicrophoneEnabled(canTransmit);

  }, [
    registered,
    holding,
    state,
    staffId,
    connectionState,
    setMicrophoneEnabled
  ]);

  useEffect(() => {
    if (
      connectionState === "failed" ||
      connectionState === "disconnected"
    ) {
      setError("Audio connection lost.");
      endConversation();
    }
  }, [connectionState, endConversation]);

  let status: PttStatus = "idle";

  if (state?.speakerId === staffId && holding) {
    status = connectionState === "connected"
      ? "transmitting"
      : "connecting";
  } else if (state?.speakerId && state.speakerId !== staffId) {
    status = connectionState === "connected"
      ? "receiving"
      : "connecting";
  } else if (holding) {
    status = "connecting";
  }

  const partnerId =
    state?.participants.find(id => id !== staffId)
    ?? null;

  return {
    state,
    status,
    holding,
    partnerId,
    remoteStream,
    connectionState,
    error,
    startTalking,
    stopTalking,
    endConversation
  };
}
