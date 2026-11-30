
import type {
  StaffPresence,
  StaffWithPresence,
  OnlineAvailability
} from "../models/staff.js";

import {
  staffRepository
} from "../repositories/staff.repository.js";

class PresenceService {
  private onlineStaff =
    new Map<string, StaffPresence>();

  register(
    staffId: string,
    socketId: string
  ): boolean {
    const staff = staffRepository.findById(staffId);

    if (!staff || this.onlineStaff.has(staffId)) {
      return false;
    }

    this.onlineStaff.set(staffId, {
      staffId,
      socketId,
      availability: "available"
    });

    return true;
  }

  unregister(socketId: string): void {
    for (const [staffId, presence] of this.onlineStaff) {
      if (presence.socketId === socketId) {
        this.onlineStaff.delete(staffId);
        break;
      }
    }
  }

  updateAvailability(
    staffId: string,
    availability: OnlineAvailability
  ): boolean {
    const presence = this.onlineStaff.get(staffId);

    if (!presence) {
      return false;
    }

    presence.availability = availability;

    return true;
  }

  getAllStaff(): StaffWithPresence[] {
    return staffRepository.findAll().map(staff => ({
      ...staff,
      availability:
        this.onlineStaff.get(staff.id)?.availability
        ?? "offline"
    }));
  }

  getPresence(
    staffId: string
  ): StaffPresence | undefined {
    return this.onlineStaff.get(staffId);
  }

  isAvailable(staffId: string): boolean {
    return (
      this.onlineStaff.get(staffId)?.availability
      === "available"
    );
  }
}

export const presenceService = new PresenceService();
