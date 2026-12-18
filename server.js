const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const rooms = new Map();
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () =>
      CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
    ).join("");
  } while (rooms.has(code));
  return code;
}

function cleanName(value) {
  return String(value || "Jogador").trim().replace(/[<>]/g, "").slice(0, 16) || "Jogador";
}

function publicPlayers(room) {
  return [...room.players.values()].map(p => ({
    id: p.id, name: p.name, x: p.x, z: p.z, yaw: p.yaw
  }));
}

function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  if (room) {
    room.players.delete(socket.id);
    socket.to(code).emit("player-left", socket.id);
    if (room.players.size === 0) rooms.delete(code);
    else io.to(code).emit("room-update", publicPlayers(room));
  }
  socket.leave(code);
  socket.data.roomCode = null;
}

io.on("connection", socket => {
  socket.on("create-room", ({ name } = {}, callback = () => {}) => {
    leaveRoom(socket);
    const code = makeCode();
    const player = {
      id: socket.id, name: cleanName(name),
      x: 0, z: 0, yaw: 0
    };
    rooms.set(code, { players: new Map([[socket.id, player]]) });
    socket.join(code);
    socket.data.roomCode = code;
    callback({ ok: true, code, players: publicPlayers(rooms.get(code)) });
  });

  socket.on("join-room", ({ code, name } = {}, callback = () => {}) => {
    leaveRoom(socket);
    const roomCode = String(code || "").trim().toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return callback({ ok: false, error: "Sala não encontrada." });
    if (room.players.size >= 4) return callback({ ok: false, error: "Sala cheia (máximo 4 jogadores)." });

    const player = {
      id: socket.id, name: cleanName(name),
      x: Math.random() * 4 - 2, z: Math.random() * 4 - 2, yaw: 0
    };
    room.players.set(socket.id, player);
    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    callback({ ok: true, code: roomCode, players: publicPlayers(room) });
    socket.to(roomCode).emit("player-joined", player);
    io.to(roomCode).emit("room-update", publicPlayers(room));
  });

  socket.on("player-move", state => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !state) return;
    const p = room.players.get(socket.id);
    if (!p) return;
    p.x = Math.max(-24, Math.min(24, Number(state.x) || 0));
    p.z = Math.max(-24, Math.min(24, Number(state.z) || 0));
    p.yaw = Number(state.yaw) || 0;
    socket.to(code).emit("player-moved", {
      id: socket.id, x: p.x, z: p.z, yaw: p.yaw
    });
  });

  socket.on("disconnect", () => leaveRoom(socket));
});

server.listen(PORT, () => console.log(`Arena Zero rodando na porta ${PORT}`));