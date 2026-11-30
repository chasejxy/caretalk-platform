
import { randomUUID } from "node:crypto";

import type {
  PttSession,
  FloorState,
  PttState,
  PttDenialReason
} from "../models/ptt.js";

import { presenceService } from "./presence.service.js";

type FloorRequestResult =
  | {
      granted: true;
      state: PttState;
    }
  | {
      granted: false;
      reason: PttDenialReason;
    };

class PttService {
  private sessions =
    new Map<string, PttSession>();

  private floors =
    new Map<string, FloorState>();

  private staffSessions =
    new Map<string, string>();

  requestFloor(
    speakerId: string,
    targetId: string
  ): FloorRequestResult {

    if (speakerId === targetId) {
      return {
        granted: false,
        reason: "INVALID_TARGET"
      };
    }

    const sender =
      presenceService.getPresence(speakerId);

    if (
      !sender ||
      sender.availability === "away"
    ) {
      return {
        granted: false,
        reason: "SENDER_UNAVAILABLE"
      };
    }

    const senderSessionId = this.getSessionIdForStaff(speakerId);
    const targetSessionId = this.getSessionIdForStaff(targetId);

    const isExistingConversation =
      senderSessionId !== undefined &&
      senderSessionId !== null &&
      senderSessionId === targetSessionId;

    const targetPresence = presenceService.getPresence(targetId);

    if (
      !targetPresence ||
      targetPresence.availability === "away" ||
      (
        targetPresence.availability === "do-not-disturb" &&
        !isExistingConversation
      )
    ) {
      return {
        granted: false,
        reason: "TARGET_UNAVAILABLE"
      };
    }
    
    let session: PttSession;

    if (senderSessionId || targetSessionId) {

      if (
        !senderSessionId ||
        senderSessionId !== targetSessionId
      ) {
        return {
          granted: false,
          reason: "USER_BUSY"
        };
      }

      session = this.sessions.get(senderSessionId)!;

    } else {

      session = {
        id: randomUUID(),
        participants: [speakerId, targetId],
        createdAt: Date.now()
      };

      this.sessions.set(session.id, session);

      this.staffSessions.set(
        speakerId,
        session.id
      );

      this.staffSessions.set(
        targetId,
        session.id
      );
    }

    const currentFloor =
      this.floors.get(session.id);

    if (currentFloor) {
      if (currentFloor.speakerId === speakerId) {
        return {
          granted: true,
          state: this.getState(session.id)!
        };
      }

      return {
        granted: false,
        reason: "FLOOR_BUSY"
      };
    }

    this.floors.set(session.id, {
      sessionId: session.id,
      speakerId,
      acquiredAt: Date.now()
    });

    return {
      granted: true,
      state: this.getState(session.id)!
    };
  }

  releaseFloor(
    sessionId: string,
    speakerId: string
  ): PttState | null {

    const floor = this.floors.get(sessionId);

    if (!floor || floor.speakerId !== speakerId) {
      return null;
    }

    this.floors.delete(sessionId);

    return this.getState(sessionId);
  }

  getSession(
    sessionId: string
  ): PttSession | undefined {
    return this.sessions.get(sessionId);
  }

  getSessionIdForStaff(
    staffId: string
  ): string | undefined {
    return this.staffSessions.get(staffId);
  }

  getState(
    sessionId: string
  ): PttState | null {

    const session = this.sessions.get(sessionId);

    if (!session) {
      return null;
    }

    return {
      sessionId: session.id,
      participants: session.participants,
      speakerId:
        this.floors.get(sessionId)?.speakerId
        ?? null
    };
  }

  isParticipant(
    sessionId: string,
    staffId: string
  ): boolean {

    const session = this.sessions.get(sessionId);

    return (
      session?.participants.includes(staffId)
      ?? false
    );
  }

  endSession(
    sessionId: string
  ): PttSession | null {

    const session = this.sessions.get(sessionId);

    if (!session) {
      return null;
    }

    this.floors.delete(sessionId);

    for (const staffId of session.participants) {
      this.staffSessions.delete(staffId);
    }

    this.sessions.delete(sessionId);

    return session;
  }

  endSessionForStaff(
    staffId: string
  ): PttSession | null {

    const sessionId =
      this.staffSessions.get(staffId);

    if (!sessionId) {
      return null;
    }

    return this.endSession(sessionId);
  }
}

export const pttService = new PttService();
