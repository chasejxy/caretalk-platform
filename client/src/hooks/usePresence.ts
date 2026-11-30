
import { useEffect, useRef, useState } from "react";

import type {
  Staff,
  OnlineAvailability
} from "../types/staff";

import type {
  LoginResponse
} from "../types/auth";

import { loginStaff } from "../services/api";

import {
  socket,
  connectSocket,
  disconnectSocket
} from "../services/socket";

export function usePresence() {
  const [staff, setStaff] = useState<Staff[]>([]);

  const [session, setSession] =
    useState<LoginResponse | null>(null);

  const [registered, setRegistered] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const loginAttempt = useRef(0);

  const staffId = session?.staff.id ?? "";

  useEffect(() => {
    if (!session) return;

    const onRegistered = () => {
      setRegistered(true);
      setError("");
    };

    const onPresenceUpdated = (members: Staff[]) => {
      setStaff(members);
    };

    const onError = (data: { message: string }) => {
      setError(data.message);
    };

    const onDisconnect = (reason: string) => {
      setRegistered(false);
      setStaff([]);

      if (reason === "io server disconnect") {
        setSession(null);
      }
    };

    const onConnectError = (err: Error) => {
      setError(err.message);
      setRegistered(false);

      if (!socket.active) {
        setSession(null);
      }
    };

    socket.on("staff:registered", onRegistered);
    socket.on("presence:updated", onPresenceUpdated);
    socket.on("staff:error", onError);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    connectSocket(session.token);

    return () => {
      socket.off("staff:registered", onRegistered);
      socket.off("presence:updated", onPresenceUpdated);
      socket.off("staff:error", onError);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);

      disconnectSocket();
    };
  }, [session]);

  async function login(
    email: string,
    password: string
  ): Promise<void> {
    const attempt = ++loginAttempt.current;

    setLoading(true);
    setError("");

    try {
      const result = await loginStaff({
        email,
        password
      });

      if (attempt === loginAttempt.current) {
        setSession(result);
      }
    } catch (err) {
      if (attempt === loginAttempt.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Login failed"
        );
      }
    } finally {
      if (attempt === loginAttempt.current) {
        setLoading(false);
      }
    }
  }

  function logout(): void {
    loginAttempt.current++;

    disconnectSocket();

    setSession(null);
    setStaff([]);
    setRegistered(false);
    setLoading(false);
    setError("");
  }

  function updateAvailability(
    availability: OnlineAvailability
  ): void {
    if (registered && socket.connected) {
      socket.emit(
        "staff:availability",
        availability
      );
    }
  }

  return {
    staff,
    staffId,
    session,
    registered,
    loading,
    error,
    login,
    logout,
    updateAvailability
  };
}
