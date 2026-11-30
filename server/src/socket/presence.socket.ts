
import type { Server, Socket } from "socket.io";
import { presenceService } from "../services/presence.service.js";

export function registerPresenceHandlers(
  io: Server,
  socket: Socket
): void {
  const staffId = socket.data.staffId as string;

  const success = presenceService.register(
    staffId,
    socket.id
  );

  if (!success) {
    socket.emit("staff:error", {
      message: "Account is already connected"
    });

    socket.disconnect(true);
    return;
  }

  socket.join("staff");

  socket.emit("staff:registered", {
    staffId
  });

  io.to("staff").emit(
    "presence:updated",
    presenceService.getAllStaff()
  );

  socket.on("staff:availability", (availability: unknown) => {
    if (
      availability !== "available" &&
      availability !== "do-not-disturb" &&
      availability !== "away"
    ) {
      socket.emit("staff:error", {
        message: "Invalid availability"
      });

      return;
    }

    presenceService.updateAvailability(
      staffId,
      availability
    );

    io.to("staff").emit(
      "presence:updated",
      presenceService.getAllStaff()
    );
  });

  socket.on("disconnect", () => {
    presenceService.unregister(socket.id);

    io.to("staff").emit(
      "presence:updated",
      presenceService.getAllStaff()
    );
  });
}
