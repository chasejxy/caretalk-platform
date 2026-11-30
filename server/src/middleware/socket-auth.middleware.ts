
import type { Socket } from "socket.io";
import { authService } from "../services/auth.service.js";

export function requireSocketAuth(
  socket: Socket,
  next: (err?: Error) => void
): void {
  const token = socket.handshake.auth.token;

  if (typeof token !== "string" || !token) {
    next(new Error("Authentication required"));
    return;
  }

  const staff = authService.verifyToken(token);

  if (!staff) {
    next(new Error("Invalid or expired token"));
    return;
  }

  socket.data.staffId = staff.id;

  next();
}
