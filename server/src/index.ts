
import express from "express";
import cors from "cors";
import { createServer as createHttpServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { readFileSync } from "node:fs";
import { Server } from "socket.io";

import { resolve } from "node:path";

import assistantRoutes from "./routes/assistant.routes.js";

import { config } from "./config.js";
import { initializeDatabase } from "./db/init.js";

import authRoutes from "./routes/auth.routes.js";
import staffRoutes from "./routes/staff.routes.js";

import { requireAuth } from "./middleware/auth.middleware.js";

import {
  registerPttHandlers
} from "./socket/ptt.socket.js";

import {
  requireSocketAuth
} from "./middleware/socket-auth.middleware.js";

import {
  registerPresenceHandlers
} from "./socket/presence.socket.js";

const PORT = config.port;
const CLIENT_URL = config.clientUrl;

// Initialize database before starting the server
initializeDatabase();

const app = express();

app.set("trust proxy", "loopback");

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/staff", requireAuth, staffRoutes);
app.use("/api/assistant", requireAuth, assistantRoutes);

// HTTP server
const httpsEnabled = process.env.HTTPS_ENABLED === "true";

const httpServer = httpsEnabled
  ? createHttpsServer(
      {
        key: readFileSync(
          resolve(process.env.HTTPS_KEY_PATH || "../certs/caretalk-key.pem")
        ),
        cert: readFileSync(
          resolve(process.env.HTTPS_CERT_PATH || "../certs/caretalk.pem")
        )
      },
      app
    )
  : createHttpServer(app);

// Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"]
  }
});

io.use(requireSocketAuth);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "CareTalk API",
    timestamp: new Date().toISOString()
  });
});

// Socket.IO connection handlers
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  registerPresenceHandlers(io, socket);

  if (!socket.connected) {
    return;
  }

  registerPttHandlers(io, socket);

  socket.on("disconnect", (reason) => {
    console.log(
      `Client disconnected: ${socket.id}, reason: ${reason}`
    );
  });
});

// Serve the compiled React application
const clientDistPath = resolve(
  process.cwd(),
  "../client/dist"
);

app.use(express.static(clientDistPath));

app.get("/", (_req, res) => {
  res.sendFile(resolve(clientDistPath, "index.html"));
});

// Start server
const host = httpsEnabled ? "0.0.0.0" : "127.0.0.1";
const protocol = httpsEnabled ? "https" : "http";

httpServer.listen(PORT, host, () => {
  console.log(
    `CareTalk server running on ${protocol}://${host}:${PORT}`
  );
});
