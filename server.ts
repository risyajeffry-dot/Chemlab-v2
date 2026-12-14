import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerRoomParticipant {
  id: string;
  name: string;
  avatarId: string;
  score: number;
  correctCount: number;
  stepsDone?: number;
  totalSteps?: number;
  finished?: boolean;
  finishMs?: number | null;
}

interface ServerRoom {
  code: string;
  gameId: string;
  hostId: string;
  started: boolean;
  matchSeq: number;
  aiBots: 0 | 1 | 2;
  aiDiff: "easy" | "medium" | "hard";
  totalRounds: number;
  questions: unknown[];
  raceChallenge?: unknown;
  participants: ServerRoomParticipant[];
  updatedAt: number;
}

const PORT = Number(process.env.PORT) || 3000;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

const rooms = new Map<string, ServerRoom>();
const roomSockets = new Map<string, Set<WebSocket>>();

function normalizeCode(raw: string): string {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

function makeRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 25; attempt++) {
    let out = "";
    for (let i = 0; i < 5; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(out)) return out;
  }
  return `L${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function broadcastRoom(code: string) {
  const room = rooms.get(code);
  const subs = roomSockets.get(code);
  if (!room || !subs || subs.size === 0) return;
  const payload = JSON.stringify({ type: "room_state", room });
  subs.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {
        // Ignore broken client socket
      }
    }
  });
}

function pruneExpiredRooms() {
  const cutoff = Date.now() - ROOM_TTL_MS;
  for (const [code, room] of rooms.entries()) {
    if (room.updatedAt < cutoff) {
      rooms.delete(code);
      roomSockets.delete(code);
    }
  }
}

setInterval(pruneExpiredRooms, 10 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.post("/api/rooms", (req, res) => {
    pruneExpiredRooms();
    const { gameId, participant, aiBots, aiDiff, totalRounds } = req.body || {};
    if (!participant || typeof participant.id !== "string") {
      return res.status(400).json({ error: "Data peserta tidak valid." });
    }
    const code = makeRoomCode();
    const room: ServerRoom = {
      code,
      gameId: typeof gameId === "string" ? gameId : "lomba_praktikum",
      hostId: participant.id,
      started: false,
      matchSeq: 0,
      aiBots: aiBots === 0 || aiBots === 2 ? aiBots : 1,
      aiDiff: aiDiff === "easy" || aiDiff === "hard" ? aiDiff : "medium",
      totalRounds: typeof totalRounds === "number" && totalRounds >= 5 ? totalRounds : 10,
      questions: [],
      raceChallenge: undefined,
      participants: [
        {
          id: participant.id,
          name: String(participant.name || "Pemain").slice(0, 24),
          avatarId: String(participant.avatarId || "lala"),
          score: 0,
          correctCount: 0,
          stepsDone: 0,
          totalSteps: 0,
          finished: false,
          finishMs: null,
        },
      ],
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    res.json({ room });
  });

  app.get("/api/rooms/:code", (req, res) => {
    const code = normalizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: `Room ${code} tidak ditemukan atau sudah kedaluwarsa.` });
    }
    res.json({ room });
  });

  app.post("/api/rooms/:code/join", (req, res) => {
    const code = normalizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: `Room ${code} tidak ditemukan. Periksa kembali kodenya!` });
    }
    const { participant } = req.body || {};
    if (!participant || typeof participant.id !== "string") {
      return res.status(400).json({ error: "Data peserta tidak valid." });
    }

    const existingIdx = room.participants.findIndex((p) => p.id === participant.id);
    if (existingIdx >= 0) {
      room.participants[existingIdx] = {
        ...room.participants[existingIdx],
        name: String(participant.name || room.participants[existingIdx].name).slice(0, 24),
        avatarId: String(participant.avatarId || room.participants[existingIdx].avatarId),
      };
    } else {
      if (room.started) {
        return res.status(409).json({ error: `Pertandingan di Room ${code} sudah dimulai!` });
      }
      if (room.participants.length >= 3) {
        return res.status(409).json({ error: `Room ${code} sudah penuh (maks. 3 pemain).` });
      }
      room.participants.push({
        id: participant.id,
        name: String(participant.name || "Pemain").slice(0, 24),
        avatarId: String(participant.avatarId || "lala"),
        score: 0,
        correctCount: 0,
        stepsDone: 0,
        totalSteps: 0,
        finished: false,
        finishMs: null,
      });
    }
    room.updatedAt = Date.now();
    broadcastRoom(code);
    res.json({ room });
  });

  app.post("/api/rooms/:code/config", (req, res) => {
    const code = normalizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Room tidak ditemukan." });
    }
    const { hostId, gameId, aiBots, aiDiff, totalRounds } = req.body || {};
    if (hostId !== room.hostId) {
      return res.status(403).json({ error: "Hanya Host yang dapat mengubah pengaturan room." });
    }
    if (typeof gameId === "string" && !room.started) room.gameId = gameId;
    if (aiBots === 0 || aiBots === 1 || aiBots === 2) room.aiBots = aiBots;
    if (aiDiff === "easy" || aiDiff === "medium" || aiDiff === "hard") room.aiDiff = aiDiff;
    if (typeof totalRounds === "number" && totalRounds >= 5 && totalRounds <= 50) room.totalRounds = totalRounds;
    room.updatedAt = Date.now();
    broadcastRoom(code);
    res.json({ room });
  });

  app.post("/api/rooms/:code/start", (req, res) => {
    const code = normalizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Room tidak ditemukan." });
    }
    const { hostId, gameId, questions, raceChallenge, aiBots, aiDiff, totalRounds } = req.body || {};
    if (hostId && room.hostId && hostId !== room.hostId) {
      return res.status(403).json({ error: "Tunggu Host memulai pertandingan." });
    }
    if (typeof gameId === "string") room.gameId = gameId;
    if (aiBots === 0 || aiBots === 1 || aiBots === 2) room.aiBots = aiBots;
    if (aiDiff === "easy" || aiDiff === "medium" || aiDiff === "hard") room.aiDiff = aiDiff;
    if (typeof totalRounds === "number" && totalRounds >= 5) room.totalRounds = totalRounds;
    room.questions = Array.isArray(questions) ? questions : [];
    room.raceChallenge = raceChallenge;
    const stepCount =
      raceChallenge && typeof raceChallenge === "object" && Array.isArray((raceChallenge as { steps?: unknown[] }).steps)
        ? (raceChallenge as { steps: unknown[] }).steps.length
        : 0;
    room.participants = room.participants.map((p) => ({
      ...p,
      score: 0,
      correctCount: 0,
      stepsDone: 0,
      totalSteps: stepCount,
      finished: false,
      finishMs: null,
    }));
    room.started = true;
    room.matchSeq += 1;
    room.updatedAt = Date.now();
    broadcastRoom(code);
    res.json({ room });
  });

  app.post("/api/rooms/:code/progress", (req, res) => {
    const code = normalizeCode(req.params.code);
    const room = rooms.get(code);
    if (!room) {
      return res.status(404).json({ error: "Room tidak ditemukan." });
    }
    const { playerId, score, correctCount, stepsDone, finished, finishMs } = req.body || {};
    if (typeof playerId !== "string") {
      return res.status(400).json({ error: "playerId wajib diisi." });
    }
    room.participants = room.participants.map((p) =>
      p.id === playerId
        ? {
            ...p,
            score: typeof score === "number" ? score : p.score,
            correctCount: typeof correctCount === "number" ? correctCount : p.correctCount,
            stepsDone: typeof stepsDone === "number" ? stepsDone : p.stepsDone,
            finished: typeof finished === "boolean" ? finished : p.finished,
            finishMs: finishMs !== undefined ? finishMs : p.finishMs,
          }
        : p
    );
    room.updatedAt = Date.now();
    broadcastRoom(code);
    res.json({ room });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws/rooms" });

  wss.on("connection", (ws) => {
    let joinedCode = "";

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as {
          type?: string;
          code?: string;
          playerId?: string;
          score?: number;
          correctCount?: number;
          stepsDone?: number;
          finished?: boolean;
          finishMs?: number | null;
        };

        if (msg.type === "ping") {
          ws.send(JSON.stringify({ type: "pong" }));
          return;
        }

        const code = normalizeCode(msg.code || joinedCode);
        if (!code) return;

        if (msg.type === "subscribe") {
          if (joinedCode && joinedCode !== code) {
            roomSockets.get(joinedCode)?.delete(ws);
          }
          joinedCode = code;
          let set = roomSockets.get(code);
          if (!set) {
            set = new Set<WebSocket>();
            roomSockets.set(code, set);
          }
          set.add(ws);
          const room = rooms.get(code);
          if (room) {
            ws.send(JSON.stringify({ type: "room_state", room }));
          }
          return;
        }

        if (msg.type === "update_progress" && typeof msg.playerId === "string") {
          const room = rooms.get(code);
          if (!room) return;
          room.participants = room.participants.map((p) =>
            p.id === msg.playerId
              ? {
                  ...p,
                  score: typeof msg.score === "number" ? msg.score : p.score,
                  correctCount: typeof msg.correctCount === "number" ? msg.correctCount : p.correctCount,
                  stepsDone: typeof msg.stepsDone === "number" ? msg.stepsDone : p.stepsDone,
                  finished: typeof msg.finished === "boolean" ? msg.finished : p.finished,
                  finishMs: msg.finishMs !== undefined ? msg.finishMs : p.finishMs,
                }
              : p
          );
          room.updatedAt = Date.now();
          broadcastRoom(code);
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on("close", () => {
      if (joinedCode) {
        roomSockets.get(joinedCode)?.delete(ws);
      }
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server ready on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
