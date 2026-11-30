
import type { Server, Socket } from "socket.io";

import type {
  PttSession,
  PttState
} from "../models/ptt.js";

import { pttService } from "../services/ptt.service.js";
import { presenceService } from "../services/presence.service.js";

const MAX_TALK_MS = 60_000;
const IDLE_TIMEOUT_MS = 30_000;

const sessionTimers =
  new Map<string, ReturnType<typeof setTimeout>>();

function clearSessionTimer(sessionId: string): void {
  const timer = sessionTimers.get(sessionId);

  if (timer) {
    clearTimeout(timer);
    sessionTimers.delete(sessionId);
  }
}

function emitToStaff(
  io: Server,
  staffId: string,
  event: string,
  payload: unknown
): void {
  const presence = presenceService.getPresence(staffId);

  if (presence) {
    io.to(presence.socketId).emit(event, payload);
  }
}

function broadcastState(
  io: Server,
  state: PttState
): void {
  for (const staffId of state.participants) {
    emitToStaff(io, staffId, "ptt:state", state);
  }
}

function notifySessionEnded(
  io: Server,
  session: PttSession,
  reason: string
): void {
  clearSessionTimer(session.id);

  for (const staffId of session.participants) {
    emitToStaff(io, staffId, "ptt:ended", {
      sessionId: session.id,
      reason
    });
  }
}

function endSession(
  io: Server,
  sessionId: string,
  reason: string
): void {
  const session = pttService.endSession(sessionId);

  if (session) {
    notifySessionEnded(io, session, reason);
  }
}

function scheduleTimeout(
  io: Server,
  sessionId: string,
  duration: number,
  reason: string
): void {
  clearSessionTimer(sessionId);

  const timer = setTimeout(() => {
    endSession(io, sessionId, reason);
  }, duration);

  sessionTimers.set(sessionId, timer);
}

export function registerPttHandlers(
  io: Server,
  socket: Socket
): void {
  const staffId = socket.data.staffId as string;

  socket.on("ptt:request", (data) => {
    const targetId = data?.targetId;
    const requestId = data?.requestId;

    if (
      typeof targetId !== "string" ||
      typeof requestId !== "string"
    ) {
      socket.emit("ptt:denied", {
        requestId,
        reason: "INVALID_TARGET"
      });
      return;
    }

    const existingSessionId =
    pttService.getSessionIdForStaff(staffId);

    const previousSpeaker = existingSessionId
    ? pttService.getState(existingSessionId)?.speakerId
    : null;

    const result = pttService.requestFloor(
      staffId,
      targetId
    );

    if (!result.granted) {
      socket.emit("ptt:denied", {
        requestId,
        targetId,
        reason: result.reason
      });
      return;
    }

    const state = result.state;

    socket.emit("ptt:granted", {
      ...state,
      requestId
    });

    broadcastState(io, state);

    if (previousSpeaker !== staffId) {
      scheduleTimeout(
        io,
        state.sessionId,
        MAX_TALK_MS,
        "TALK_TIMEOUT"
      );
    }
  });

  socket.on("ptt:release", (data) => {
    const sessionId = data?.sessionId;

    if (typeof sessionId !== "string") {
      return;
    }

    const state = pttService.releaseFloor(
      sessionId,
      staffId
    );

    if (!state) return;

    broadcastState(io, state);

    scheduleTimeout(
      io,
      sessionId,
      IDLE_TIMEOUT_MS,
      "IDLE_TIMEOUT"
    );
  });

  socket.on("ptt:end", (data) => {
    const sessionId = data?.sessionId;

    if (
      typeof sessionId !== "string" ||
      !pttService.isParticipant(sessionId, staffId)
    ) {
      return;
    }

    endSession(io, sessionId, "USER_ENDED");
  });

  // WebRTC signaling
  const signalingEvents = [
    "webrtc:offer",
    "webrtc:answer",
    "webrtc:ice-candidate"
  ] as const;

  for (const event of signalingEvents) {
    socket.on(event, (data) => {
      const sessionId = data?.sessionId;
      const signal = data?.signal;

      if (
        typeof sessionId !== "string" ||
        !signal ||
        typeof signal !== "object"
      ) {
        return;
      }

      const session =
        pttService.getSession(sessionId);

      if (
        !session ||
        !session.participants.includes(staffId)
      ) {
        return;
      }

      const targetId = session.participants.find(
        id => id !== staffId
      );

      if (!targetId) return;

      emitToStaff(io, targetId, event, {
        sessionId,
        senderId: staffId,
        signal
      });
    });
  }

  socket.on("staff:availability", (availability) => {
    if (
      availability === "away" ||
      availability === "do-not-disturb"
    ) {
      const session =
        pttService.endSessionForStaff(staffId);

      if (session) {
        notifySessionEnded(
          io,
          session,
          "AVAILABILITY_CHANGED"
        );
      }
    }
  });

  socket.on("disconnect", () => {
    const session =
      pttService.endSessionForStaff(staffId);

    if (session) {
      notifySessionEnded(
        io,
        session,
        "USER_DISCONNECTED"
      );
    }
  });
}
