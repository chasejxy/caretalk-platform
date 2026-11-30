
import { io } from "socket.io-client";
import { API_URL } from "./api";

export const socket = io(API_URL, {
  autoConnect: false,
  transports: ["websocket"]
});

export function connectSocket(token: string): void {
  socket.auth = { token };
  socket.connect();
}

export function disconnectSocket(): void {
  socket.disconnect();
  socket.auth = {};
}
