export interface PttState {
  sessionId: string;
  participants: [string, string];
  speakerId: string | null;
}

export interface PttGranted extends PttState {
  requestId: string;
}

export interface PttDenied {
  requestId: string;
  targetId?: string;
  reason: string;
}

export interface PttEnded {
  sessionId: string;
  reason: string;
}

export interface WebRTCSignal<T> {
  sessionId: string;
  senderId: string;
  signal: T;
}

export type PttStatus =
  | "idle"
  | "connecting"
  | "transmitting"
  | "receiving";