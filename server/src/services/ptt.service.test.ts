import {
  describe,
  it,
  expect,
  beforeEach,
  vi
} from "vitest";

vi.mock("./presence.service.js", () => ({
  presenceService: {
    getPresence: vi.fn()
  }
}));

import { pttService } from "./ptt.service.js";
import { presenceService } from "./presence.service.js";

import type {
  OnlineAvailability
} from "../models/staff.js";

const staffIds = ["anna", "jack", "peter"];

const onlineStaff =
  new Map<string, OnlineAvailability>();

describe("PttService", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Clean up sessions from previous tests.
    for (const staffId of staffIds) {
      pttService.endSessionForStaff(staffId);
    }

    onlineStaff.clear();

    for (const staffId of staffIds) {
      onlineStaff.set(staffId, "available");
    }

    vi.mocked(
      presenceService.getPresence
    ).mockImplementation((staffId) => {
      const availability = onlineStaff.get(staffId);

      if (!availability) {
        return undefined;
      }

      return {
        staffId,
        socketId: `socket-${staffId}`,
        availability
      };
    });
  });

  function startConversation() {
    const result =
      pttService.requestFloor("anna", "jack");

    expect(result.granted).toBe(true);

    if (!result.granted) {
      throw new Error("Expected floor to be granted");
    }

    return result.state.sessionId;
  }

  it("grants the floor to an available staff member", () => {
    const sessionId = startConversation();

    expect(pttService.getState(sessionId)).toMatchObject({
      speakerId: "anna",
      participants: ["anna", "jack"]
    });
  });

  it("prevents a staff member from calling themselves", () => {
    expect(
      pttService.requestFloor("anna", "anna")
    ).toEqual({
      granted: false,
      reason: "INVALID_TARGET"
    });
  });

  it("allows only one speaker at a time", () => {
    startConversation();

    expect(
      pttService.requestFloor("jack", "anna")
    ).toEqual({
      granted: false,
      reason: "FLOOR_BUSY"
    });
  });

  it("allows the other participant to speak after release", () => {
    const sessionId = startConversation();

    const released =
      pttService.releaseFloor(sessionId, "anna");

    expect(released?.speakerId).toBeNull();

    const result =
      pttService.requestFloor("jack", "anna");

    expect(result).toMatchObject({
      granted: true,
      state: {
        sessionId,
        speakerId: "jack"
      }
    });
  });

  it("handles repeated floor requests idempotently", () => {
    const sessionId = startConversation();

    expect(
      pttService.requestFloor("anna", "jack")
    ).toMatchObject({
      granted: true,
      state: {
        sessionId,
        speakerId: "anna"
      }
    });
  });

  it("prevents another participant from releasing the floor", () => {
    const sessionId = startConversation();

    expect(
      pttService.releaseFloor(sessionId, "jack")
    ).toBeNull();

    expect(
      pttService.getState(sessionId)?.speakerId
    ).toBe("anna");
  });

  it("rejects calls to offline staff", () => {
    onlineStaff.delete("jack");

    expect(
      pttService.requestFloor("anna", "jack")
    ).toEqual({
      granted: false,
      reason: "TARGET_UNAVAILABLE"
    });
  });

  it("rejects calls to staff who are away", () => {
    onlineStaff.set("jack", "away");

    expect(
      pttService.requestFloor("anna", "jack")
    ).toEqual({
      granted: false,
      reason: "TARGET_UNAVAILABLE"
    });
  });

  it("rejects new calls to staff in Do Not Disturb mode", () => {
    onlineStaff.set("jack", "do-not-disturb");

    expect(
      pttService.requestFloor("anna", "jack")
    ).toEqual({
      granted: false,
      reason: "TARGET_UNAVAILABLE"
    });
  });

  it("allows a reply when the initiator is in Do Not Disturb mode", () => {
    onlineStaff.set("anna", "do-not-disturb");

    const sessionId = startConversation();

    pttService.releaseFloor(sessionId, "anna");

    expect(
      pttService.requestFloor("jack", "anna")
    ).toMatchObject({
      granted: true,
      state: {
        sessionId,
        speakerId: "jack"
      }
    });
  });

  it("rejects outgoing calls from staff who are away", () => {
    onlineStaff.set("anna", "away");

    expect(
      pttService.requestFloor("anna", "jack")
    ).toEqual({
      granted: false,
      reason: "SENDER_UNAVAILABLE"
    });
  });

  it("prevents a third staff member from interrupting a session", () => {
    startConversation();

    expect(
      pttService.requestFloor("peter", "jack")
    ).toEqual({
      granted: false,
      reason: "USER_BUSY"
    });
  });

  it("cleans up session and floor state when a conversation ends", () => {
    const sessionId = startConversation();

    pttService.endSession(sessionId);

    expect(
      pttService.getSession(sessionId)
    ).toBeUndefined();

    expect(
      pttService.getState(sessionId)
    ).toBeNull();

    expect(
      pttService.getSessionIdForStaff("anna")
    ).toBeUndefined();

    expect(
      pttService.getSessionIdForStaff("jack")
    ).toBeUndefined();
  });

  it("cleans up a session when a participant disconnects", () => {
    const sessionId = startConversation();

    pttService.endSessionForStaff("anna");

    expect(
      pttService.getState(sessionId)
    ).toBeNull();

    expect(
      pttService.requestFloor("peter", "jack")
    ).toMatchObject({
      granted: true
    });
  });
});
