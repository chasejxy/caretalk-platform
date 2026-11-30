
import { useEffect, useRef, useState } from "react";

import type { Staff } from "../types/staff";
import type { PttStatus } from "../types/ptt";

interface PushToTalkProps {
  target: Staff | null;
  status: PttStatus;
  holding: boolean;
  canTalk: boolean;
  hasSession: boolean;
  remoteStream: MediaStream | null;
  error: string;
  onStart: () => void;
  onStop: () => void;
  onEnd: () => void;
}

const statusLabels: Record<PttStatus, string> = {
  idle: "Ready",
  connecting: "Connecting...",
  transmitting: "Transmitting",
  receiving: "Receiving"
};

export function PushToTalk({
  target,
  status,
  holding,
  canTalk,
  hasSession,
  remoteStream,
  error,
  onStart,
  onStop,
  onEnd
}: PushToTalkProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [audioBlocked, setAudioBlocked] =
    useState(false);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.srcObject = remoteStream;

    let active = true;

    if (remoteStream) {
      audio.play()
        .then(() => {
          if (active) setAudioBlocked(false);
        })
        .catch(() => {
          if (active) setAudioBlocked(true);
        });
    }

    return () => {
      active = false;
      audio.srcObject = null;
    };
  }, [remoteStream]);

  useEffect(() => {
    const handleBlur = () => onStop();

    const handleVisibility = () => {
      if (document.hidden) {
        onStop();
      }
    };

    window.addEventListener("blur", handleBlur);

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      window.removeEventListener("blur", handleBlur);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [onStop]);

  async function enableAudio() {
    try {
      await audioRef.current?.play();
      setAudioBlocked(false);
    } catch {
      setAudioBlocked(true);
    }
  }

  return (
    <section className="panel ptt-panel">
      <audio
        ref={audioRef}
        autoPlay
        playsInline
        muted={status !== "receiving"}
      />

      <div className="section-header">
        <h2>Direct Push-to-Talk</h2>
        <span className="subtitle">Live audio</span>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {remoteStream && audioBlocked && (
        <button
          className="primary"
          onClick={enableAudio}
        >
          Enable Audio
        </button>
      )}

      {!target ? (
        <div className="ptt-empty">
          <p>Select a colleague to start talking.</p>
          <p className="subtitle">
            Your microphone is muted by default.
          </p>
        </div>
      ) : (
        <>
          <div className="ptt-target">
            <div className="avatar ptt-avatar">
              {target.name.charAt(0)}
            </div>

            <h2>{target.name}</h2>

            <p className="subtitle">
              {target.role}
            </p>

            <span className={`ptt-status ${status}`}>
              {statusLabels[status]}
            </span>
          </div>

          <div className="ptt-controls">
            <button
              type="button"
              className={
                `ptt-button ${status} ${
                  holding ? "holding" : ""
                }`
              }
              disabled={!canTalk && !holding}
              aria-label="Hold to talk"
              aria-pressed={holding}
              onPointerDown={event => {
                if (event.button !== 0 || !canTalk) {
                  return;
                }

                event.preventDefault();

                event.currentTarget.setPointerCapture(
                  event.pointerId
                );

                onStart();
              }}
              onPointerUp={onStop}
              onPointerCancel={onStop}
              onLostPointerCapture={onStop}
              onBlur={onStop}
              onContextMenu={event => {
                event.preventDefault();
              }}
              onKeyDown={event => {
                if (
                  event.key === " " ||
                  event.key === "Enter"
                ) {
                  event.preventDefault();

                  if (!event.repeat && canTalk) {
                    onStart();
                  }
                }
              }}
              onKeyUp={event => {
                if (
                  event.key === " " ||
                  event.key === "Enter"
                ) {
                  event.preventDefault();
                  onStop();
                }
              }}
            >
              <svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect
                  x="9"
                  y="2"
                  width="6"
                  height="12"
                  rx="3"
                />
                <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                <path d="M12 19v3M8 22h8" />
              </svg>
            </button>

            <h3>
              {status === "transmitting"
                ? "Release to Stop"
                : status === "receiving"
                  ? "Listening..."
                  : holding
                    ? "Connecting..."
                    : "Hold to Talk"}
            </h3>

            <p className="subtitle">
              {holding
                ? "Release to mute your microphone"
                : "Press and hold to transmit audio"}
            </p>
          </div>

          {hasSession && (
            <button
              className="end-conversation"
              onClick={onEnd}
            >
              End Conversation
            </button>
          )}
        </>
      )}
    </section>
  );
}
