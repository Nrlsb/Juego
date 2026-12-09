import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { handleRoomsRequest } from './roomsHandler.js';
import {
  clearTuttiTimer,
  createInitialTuttiState,
  handleTuttiAction,
  serializeTuttiForPlayer,
} from './games/tuttiFruttiRoom.js';
import {
  createInitialQuienSoyState,
  handleQuienSoyAction,
  serializeQuienSoyForPlayer,
} from './games/quienSoyRoom.js';
import {
  createInitialMonopolyState,
  handleMonopolyAction,
  serializeMonopolyForPlayer,
} from './games/monopolyRoom.js';
import {
  clearPeliculaTimer,
  createInitialPeliculaState,
  handlePeliculaAction,
  serializePeliculaForPlayer,
} from './games/adivinaPeliculaRoom.js';
import {
  createInitialDtLigaState,
  handleDtLigaAction,
  serializeDtLigaForPlayer,
} from './games/dtLigaRoom.js';
import {
  createInitialImpostorState,
  handleImpostorAction,
  serializeImpostorForPlayer,
} from './games/impostorRoom.js';
import {
  createInitialFutbolistaState,
  handleFutbolistaAction,
  serializeFutbolistaForPlayer,
} from './games/adivinaFutbolistaRoom.js';
import {
  deleteServerSave,
  listServerSaves,
  readServerSave,
  writeServerSave,
} from './futbolSaves.js';

function loadEnvFile(filename) {
  const filePath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(filePath)) return;
  try {
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignorar error de lectura de .env
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

const PORT = Number(process.env.PORT) || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const GAME_LIMITS = {
  'tutti-frutti': { min: 2, max: 6, label: 'Tutti Frutti (Basta)' },
  'quien-soy': { min: 2, max: 8, label: '¿Quién Soy?' },
  monopoly: { min: 2, max: 4, label: 'Monopoly — La Gran Ciudad' },
  'adivina-pelicula': { min: 2, max: 8, label: 'Adiviná la Película o Serie' },
  'dt-liga': { min: 2, max: 8, label: 'DT de Liga' },
  'el-impostor': { min: 3, max: 10, label: 'El Impostor' },
  'adivina-futbolista': { min: 2, max: 8, label: 'Adiviná el Futbolista' },
};

const DEFAULT_CONFIGS = {
  'tutti-frutti': {
    rounds: 5,
    turnSeconds: 60,
    includeHardLetters: false,
    categoryIds: [
      'nombre',
      'pais_ciudad',
      'animal',
      'comida',
      'objeto',
      'pelicula_serie',
    ],
  },
  'quien-soy': {
    roundsPerPlayer: 1,
    categoryIds: [
      'famosos',
      'cine_series',
      'deportes',
      'animales',
      'ficcion',
      'objetos_profesiones',
    ],
  },
  monopoly: {
    startingMoney: 1500,
    maxRounds: 20,
    freeParkingPool: true,
  },
  'adivina-pelicula': {
    rounds: 5,
    answerMode: 'text',
    mediaType: 'all',
    era: 'all',
    categoryIds: [
      'accion_aventura',
      'ciencia_ficcion',
      'animacion',
      'drama_clasicos',
      'comedia_suspenso',
      'cine_hispano',
    ],
  },
  'dt-liga': {
    countryCode: 'arg',
    tier: 1,
    doubleLeg: true,
  },
  'el-impostor': {
    impostorsCount: 1,
    showCategoryToImpostor: true,
    categoryIds: ['lugares', 'comidas', 'deportes', 'objetos', 'profesiones', 'cultura'],
  },
  'adivina-futbolista': {
    rounds: 5,
    region: 'all',
  },
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rooms = new Map();

function generateRoomCode() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `M${Date.now().toString(36).slice(-3).toUpperCase()}`;
}

function serializeGameForPlayer(room, playerId) {
  if (!room.gameState) return null;
  if (room.gameState.gameId === 'tutti-frutti') {
    return serializeTuttiForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'quien-soy') {
    return serializeQuienSoyForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'monopoly') {
    return serializeMonopolyForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'adivina-pelicula') {
    return serializePeliculaForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'dt-liga') {
    return serializeDtLigaForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'el-impostor') {
    return serializeImpostorForPlayer(room.gameState, playerId);
  }
  if (room.gameState.gameId === 'adivina-futbolista') {
    return serializeFutbolistaForPlayer(room.gameState, playerId);
  }
  return null;
}

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

app.all('/api/rooms', (req, res) => {
  handleRoomsRequest(req, res);
});

app.get('/api/futbol/saves', (_req, res) => {
  res.json({ ok: true, saves: listServerSaves() });
});

app.get('/api/futbol/saves/:id', (req, res) => {
  const career = readServerSave(req.params.id);
  if (!career) {
    res.status(404).json({ ok: false, error: 'Partida no encontrada.' });
    return;
  }
  res.json({ ok: true, career });
});

app.post('/api/futbol/saves', (req, res) => {
  const career = req.body?.career;
  if (!career?.id || !career?.userClubId || !career?.tier1 || !career?.tier2) {
    res.status(400).json({ ok: false, error: 'Datos de carrera inválidos.' });
    return;
  }
  const meta = writeServerSave(career);
  if (!meta) {
    res.status(400).json({ ok: false, error: 'ID de carrera inválido.' });
    return;
  }
  res.json({ ok: true, meta });
});

app.delete('/api/futbol/saves/:id', (req, res) => {
  const deleted = deleteServerSave(req.params.id);
  res.json({ ok: true, deleted });
});

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

function broadcastRoom(room) {
  for (const player of room.players) {
    io.to(player.id).emit('room:state', {
      code: room.code,
      hostId: room.hostId,
      phase: room.phase,
      gameId: room.gameId,
      configs: room.configs,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        isHost: p.id === room.hostId,
      })),
      gameState: serializeGameForPlayer(room, player.id),
    });
  }
}

function removePlayerFromRoom(socket) {
  const code = socket.data?.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== socket.id);

  if (room.players.length === 0) {
    clearTuttiTimer(room);
    clearPeliculaTimer(room);
    rooms.delete(code);
    return;
  }

  if (room.hostId === socket.id) {
    room.hostId = room.players[0].id;
  }

  // Si un juego activo se queda con menos de 2 personas, volvemos al lobby con aviso
  if (room.phase === 'playing' && room.players.length < 2) {
    clearTuttiTimer(room);
    clearPeliculaTimer(room);
    room.phase = 'lobby';
    room.gameState = null;
    io.to(code).emit(
      'room:notice',
      'Quedó menos de 2 jugadores en la sala. Volvieron al lobby.'
    );
  }

  broadcastRoom(room);
}

io.on('connection', (socket) => {
  socket.on('room:create', (payload = {}, ack) => {
    const playerName = String(payload.playerName || '').trim().slice(0, 20);
    const gameId = GAME_LIMITS[payload.gameId] ? payload.gameId : 'tutti-frutti';

    if (!playerName) {
      ack?.({ ok: false, error: 'Escribí tu nombre antes de crear una sala.' });
      return;
    }

    removePlayerFromRoom(socket);

    const code = generateRoomCode();
    const room = {
      code,
      hostId: socket.id,
      phase: 'lobby',
      gameId,
      configs: structuredClone(DEFAULT_CONFIGS),
      players: [{ id: socket.id, name: playerName }],
      gameState: null,
      gameTimer: null,
    };

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;

    ack?.({ ok: true, code, playerId: socket.id });
    broadcastRoom(room);
  });

  socket.on('room:join', (payload = {}, ack) => {
    const code = String(payload.code || '').trim().toUpperCase();
    const playerName = String(payload.playerName || '').trim().slice(0, 20);

    if (!code || code.length < 4) {
      ack?.({ ok: false, error: 'Ingresá un código de sala válido de 4 letras.' });
      return;
    }
    if (!playerName) {
      ack?.({ ok: false, error: 'Escribí tu nombre antes de unirte.' });
      return;
    }

    const room = rooms.get(code);
    if (!room) {
      ack?.({ ok: false, error: `No encontramos ninguna sala con el código ${code}.` });
      return;
    }
    if (room.phase !== 'lobby') {
      ack?.({
        ok: false,
        error: 'Esa sala ya tiene una partida en curso. Esperá a que vuelvan al lobby.',
      });
      return;
    }

    const limits = GAME_LIMITS[room.gameId] || GAME_LIMITS['tutti-frutti'];
    if (room.players.length >= limits.max) {
      ack?.({
        ok: false,
        error: `La sala está llena (máximo ${limits.max} jugadores para ${limits.label}).`,
      });
      return;
    }

    removePlayerFromRoom(socket);

    const nameExists = room.players.some(
      (p) => p.name.toLowerCase() === playerName.toLowerCase()
    );
    const finalName = nameExists
      ? `${playerName} ${room.players.length + 1}`
      : playerName;

    room.players.push({ id: socket.id, name: finalName });
    socket.join(code);
    socket.data.roomCode = code;

    ack?.({ ok: true, code, playerId: socket.id });
    broadcastRoom(room);
  });

  socket.on('room:update_config', (payload = {}) => {
    const room = rooms.get(socket.data?.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;

    if (payload.gameId && GAME_LIMITS[payload.gameId]) {
      room.gameId = payload.gameId;
    }
    if (payload.configPatch && typeof payload.configPatch === 'object') {
      const targetGame = payload.gameId || room.gameId;
      room.configs[targetGame] = {
        ...room.configs[targetGame],
        ...payload.configPatch,
      };
    }

    broadcastRoom(room);
  });

  socket.on('room:start_game', (_payload, ack) => {
    const room = rooms.get(socket.data?.roomCode);
    if (!room) {
      ack?.({ ok: false, error: 'La sala no existe.' });
      return;
    }
    if (room.hostId !== socket.id) {
      ack?.({ ok: false, error: 'Solo quien creó la sala puede iniciar.' });
      return;
    }

    const limits = GAME_LIMITS[room.gameId];
    if (room.players.length < limits.min) {
      ack?.({
        ok: false,
        error: `Se necesitan al menos ${limits.min} jugadores conectados.`,
      });
      return;
    }
    if (room.players.length > limits.max) {
      ack?.({
        ok: false,
        error: `${limits.label} admite hasta ${limits.max} jugadores en la sala.`,
      });
      return;
    }

    clearTuttiTimer(room);
    clearPeliculaTimer(room);
    room.phase = 'playing';

    if (room.gameId === 'tutti-frutti') {
      createInitialTuttiState(room, room.configs['tutti-frutti'], broadcastRoom);
    } else if (room.gameId === 'quien-soy') {
      createInitialQuienSoyState(room, room.configs['quien-soy']);
    } else if (room.gameId === 'monopoly') {
      createInitialMonopolyState(room, room.configs.monopoly);
    } else if (room.gameId === 'adivina-pelicula') {
      createInitialPeliculaState(
        room,
        room.configs['adivina-pelicula'],
        broadcastRoom
      );
    } else if (room.gameId === 'dt-liga') {
      createInitialDtLigaState(room, room.configs['dt-liga']);
    } else if (room.gameId === 'el-impostor') {
      createInitialImpostorState(room, room.configs['el-impostor']);
    } else if (room.gameId === 'adivina-futbolista') {
      createInitialFutbolistaState(room, room.configs['adivina-futbolista']);
    }

    ack?.({ ok: true });
    broadcastRoom(room);
  });

  socket.on('room:game_action', (payload = {}) => {
    const room = rooms.get(socket.data?.roomCode);
    if (!room || room.phase !== 'playing' || !room.gameState) return;

    const { action, data } = payload;
    let shouldBroadcast = false;

    if (room.gameState.gameId === 'tutti-frutti') {
      shouldBroadcast = handleTuttiAction(
        room,
        socket.id,
        action,
        data,
        broadcastRoom
      );
    } else if (room.gameState.gameId === 'quien-soy') {
      shouldBroadcast = handleQuienSoyAction(room, socket.id, action, data);
    } else if (room.gameState.gameId === 'monopoly') {
      shouldBroadcast = handleMonopolyAction(room, socket.id, action, data);
    } else if (room.gameState.gameId === 'adivina-pelicula') {
      shouldBroadcast = handlePeliculaAction(
        room,
        socket.id,
        action,
        data,
        broadcastRoom
      );
    } else if (room.gameState.gameId === 'dt-liga') {
      shouldBroadcast = handleDtLigaAction(room, socket.id, action, data);
    } else if (room.gameState.gameId === 'el-impostor') {
      shouldBroadcast = handleImpostorAction(room, socket.id, action, data);
    } else if (room.gameState.gameId === 'adivina-futbolista') {
      shouldBroadcast = handleFutbolistaAction(room, socket.id, action, data);
    }

    if (shouldBroadcast) {
      broadcastRoom(room);
    }
  });

  socket.on('room:return_lobby', () => {
    const room = rooms.get(socket.data?.roomCode);
    if (!room || room.hostId !== socket.id) return;
    clearTuttiTimer(room);
    clearPeliculaTimer(room);
    room.phase = 'lobby';
    room.gameState = null;
    broadcastRoom(room);
  });

  socket.on('room:leave', () => {
    removePlayerFromRoom(socket);
  });

  socket.on('disconnect', () => {
    removePlayerFromRoom(socket);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor de La Mesa escuchando en http://0.0.0.0:${PORT}`);
});
