export type Availability =
  | "available"
  | "do-not-disturb"
  | "away"
  | "offline";

export type OnlineAvailability =
  Exclude<Availability, "offline">;

export interface Staff {
  id: string;
  name: string;
  role: string;
}

export interface StaffPresence {
  staffId: string;
  socketId: string;
  availability: OnlineAvailability;
}

export interface StaffWithPresence extends Staff {
  availability: Availability;
}