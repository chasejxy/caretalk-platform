
export interface PttSession {
  id: string;
  participants: [string, string];
  createdAt: number;
}

export interface FloorState {
  sessionId: string;
  speakerId: string;
  acquiredAt: number;
}

export interface PttState {
  sessionId: string;
  participants: [string, string];
  speakerId: string | null;
}

export type PttDenialReason =
  | "INVALID_TARGET"
  | "TARGET_UNAVAILABLE"
  | "SENDER_UNAVAILABLE"
  | "FLOOR_BUSY"
  | "USER_BUSY";
