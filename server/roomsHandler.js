import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
  advanceTuttiTimers,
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
  advancePeliculaTimers,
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

export const GAME_LIMITS = {
  'tutti-frutti': { min: 2, max: 6, label: 'Tutti Frutti (Basta)' },
  'quien-soy': { min: 2, max: 8, label: '¿Quién Soy?' },
  monopoly: { min: 2, max: 4, label: 'Monopoly — La Gran Ciudad' },
  'adivina-pelicula': { min: 2, max: 8, label: 'Adiviná la Película o Serie' },
  'dt-liga': { min: 2, max: 8, label: 'DT de Liga' },
  'el-impostor': { min: 3, max: 10, label: 'El Impostor' },
  'adivina-futbolista': { min: 2, max: 8, label: 'Adiviná el Futbolista' },
};

export const DEFAULT_CONFIGS = {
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
    categoryIds: [
      'lugares',
      'comidas',
      'deportes',
      'objetos',
      'profesiones',
      'cultura',
    ],
  },
  'adivina-futbolista': {
    rounds: 5,
    region: 'all',
  },
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_RETRY_ATTEMPTS = 4;
const STALE_ROOM_MS = 24 * 60 * 60 * 1000;

let adminClient = null;
let cachedEnvKey = '';

function getAdminSupabase() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!url || !key || key === 'PEGAR_TU_SECRET_KEY_AQUI') {
    return null;
  }

  const signature = `${url}:${key}`;
  if (!adminClient || cachedEnvKey !== signature) {
    adminClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedEnvKey = signature;
  }
  return adminClient;
}

function generateRoomCodeCandidate() {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function createPlayerCredentials(name) {
  return {
    id: `p_${crypto.randomBytes(4).toString('hex')}`,
    name,
    token: crypto.randomUUID(),
  };
}

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

function serializeGameForPlayer(gameState, playerId) {
  if (!gameState) return null;
  if (gameState.gameId === 'tutti-frutti') {
    return serializeTuttiForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'quien-soy') {
    return serializeQuienSoyForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'monopoly') {
    return serializeMonopolyForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'adivina-pelicula') {
    return serializePeliculaForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'dt-liga') {
    return serializeDtLigaForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'el-impostor') {
    return serializeImpostorForPlayer(gameState, playerId);
  }
  if (gameState.gameId === 'adivina-futbolista') {
    return serializeFutbolistaForPlayer(gameState, playerId);
  }
  return null;
}

function serializeRoomForClient(row, playerId) {
  const players = Array.isArray(row.players) ? row.players : [];
  return {
    code: row.code,
    hostId: row.host_id,
    phase: row.phase,
    gameId: row.game_id,
    configs: row.configs || {},
    version: Number(row.version) || 1,
    notice: row.notice || '',
    isSaved: Boolean(row.is_saved),
    savedLabel: row.saved_label || '',
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.id === row.host_id,
    })),
    gameState: serializeGameForPlayer(row.game_state, playerId),
  };
}

function buildRuntimeRoom(row) {
  return {
    code: row.code,
    hostId: row.host_id,
    phase: row.phase,
    gameId: row.game_id,
    configs: structuredClone(row.configs || DEFAULT_CONFIGS),
    players: structuredClone(Array.isArray(row.players) ? row.players : []),
    gameState: row.game_state ? structuredClone(row.game_state) : null,
    gameTimer: null,
  };
}

function advanceRoomTimers(runtimeRoom) {
  const gameId = runtimeRoom?.gameState?.gameId;
  if (gameId === 'tutti-frutti') {
    return advanceTuttiTimers(runtimeRoom);
  }
  if (gameId === 'adivina-pelicula') {
    return advancePeliculaTimers(runtimeRoom);
  }
  return false;
}

function verifyPlayerInRow(row, playerId, playerToken) {
  if (!playerId || !playerToken) return null;
  const players = Array.isArray(row.players) ? row.players : [];
  return (
    players.find((p) => p.id === playerId && p.token === playerToken) || null
  );
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch {
      return {};
    }
  }

  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        resolve({});
      }
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function mutateRoomWithRetry(supabase, code, mutator) {
  for (let attempt = 0; attempt < MAX_RETRY_ATTEMPTS; attempt += 1) {
    const { data: row, error: fetchError } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', code)
      .maybeSingle();

    if (fetchError) {
      throw new Error(fetchError.message || 'Error leyendo la sala.');
    }

    if (!row) {
      return { notFound: true };
    }

    const decision = mutator(row);
    if (!decision) {
      return { status: 400, payload: { ok: false, error: 'Acción inválida.' } };
    }

    if (decision.errorStatus || decision.error) {
      return {
        status: decision.errorStatus || 400,
        payload: { ok: false, error: decision.error || 'No se pudo procesar.' },
      };
    }

    if (decision.action === 'noop') {
      return { status: 200, row, result: decision.result };
    }

    if (decision.action === 'delete') {
      const { error: delError } = await supabase
        .from('rooms')
        .delete()
        .eq('code', code)
        .eq('version', row.version);

      if (!delError) {
        return { status: 200, deleted: true, result: decision.result };
      }
      continue;
    }

    if (decision.action === 'update') {
      const nextVersion = (Number(row.version) || 1) + 1;
      const { data: updatedRow, error: updateError } = await supabase
        .from('rooms')
        .update({
          ...decision.nextRow,
          version: nextVersion,
          updated_at: new Date().toISOString(),
        })
        .eq('code', code)
        .eq('version', row.version)
        .select('*')
        .maybeSingle();

      if (updateError) {
        throw new Error(updateError.message || 'Error guardando la sala.');
      }
      if (updatedRow) {
        return { status: 200, row: updatedRow, result: decision.result };
      }
      // Conflicto de versión concurrente: reintentar
    }
  }

  return {
    status: 409,
    payload: {
      ok: false,
      error: 'La sala se actualizó al mismo tiempo. Volvé a intentarlo.',
    },
  };
}

async function cleanupStaleRooms(supabase) {
  try {
    const cutoff = new Date(Date.now() - STALE_ROOM_MS).toISOString();
    await supabase
      .from('rooms')
      .delete()
      .eq('is_saved', false)
      .lt('updated_at', cutoff);
  } catch {
    // Limpieza en segundo plano no bloqueante
  }
}

async function resolveAuthUserId(supabase, req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();
  if (!token) return null;
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;
    return data.user.id;
  } catch {
    return null;
  }
}

async function handleCreate(supabase, body) {
  const playerName = String(body.playerName || '').trim().slice(0, 20);
  const gameId = GAME_LIMITS[body.gameId] ? body.gameId : 'tutti-frutti';

  if (!playerName) {
    return {
      status: 400,
      payload: { ok: false, error: 'Escribí tu nombre antes de crear una sala.' },
    };
  }

  const player = createPlayerCredentials(playerName);

  for (let attempt = 0; attempt < 15; attempt += 1) {
    const code = generateRoomCodeCandidate();
    const rowToInsert = {
      code,
      host_id: player.id,
      phase: 'lobby',
      game_id: gameId,
      configs: structuredClone(DEFAULT_CONFIGS),
      players: [player],
      game_state: null,
      version: 1,
      notice: null,
      updated_at: new Date().toISOString(),
    };

    const { data: inserted, error } = await supabase
      .from('rooms')
      .insert(rowToInsert)
      .select('*')
      .single();

    if (!error && inserted) {
      void cleanupStaleRooms(supabase);
      return {
        status: 200,
        payload: {
          ok: true,
          code,
          playerId: player.id,
          playerToken: player.token,
          room: serializeRoomForClient(inserted, player.id),
        },
      };
    }

    if (error && error.code !== '23505') {
      throw new Error(error.message || 'No se pudo crear la sala en Supabase.');
    }
  }

  return {
    status: 500,
    payload: { ok: false, error: 'No se pudo generar un código libre. Probá de nuevo.' },
  };
}

async function handleJoin(supabase, body) {
  const code = normalizeCode(body.code);
  const playerName = String(body.playerName || '').trim().slice(0, 20);

  if (!code || code.length < 4) {
    return {
      status: 400,
      payload: { ok: false, error: 'Ingresá un código de sala válido de 4 letras.' },
    };
  }
  if (!playerName) {
    return {
      status: 400,
      payload: { ok: false, error: 'Escribí tu nombre antes de unirte.' },
    };
  }

  let joinedPlayer = null;
  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (row.phase !== 'lobby') {
      return {
        errorStatus: 409,
        error: 'Esa sala ya tiene una partida en curso. Esperá a que vuelvan al lobby.',
      };
    }

    const players = Array.isArray(row.players) ? [...row.players] : [];
    const limits = GAME_LIMITS[row.game_id] || GAME_LIMITS['tutti-frutti'];
    if (players.length >= limits.max) {
      return {
        errorStatus: 409,
        error: `La sala está llena (máximo ${limits.max} jugadores para ${limits.label}).`,
      };
    }

    const nameExists = players.some(
      (p) => p.name.toLowerCase() === playerName.toLowerCase()
    );
    const finalName = nameExists
      ? `${playerName} ${players.length + 1}`
      : playerName;

    joinedPlayer = createPlayerCredentials(finalName);
    players.push(joinedPlayer);

    return {
      action: 'update',
      nextRow: {
        players,
        notice: null,
      },
    };
  });

  if (outcome.notFound) {
    return {
      status: 404,
      payload: {
        ok: false,
        error: `No encontramos ninguna sala con el código ${code}.`,
      },
    };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      code,
      playerId: joinedPlayer.id,
      playerToken: joinedPlayer.token,
      room: serializeRoomForClient(outcome.row, joinedPlayer.id),
    },
  };
}

async function handleState(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return {
        errorStatus: 403,
        error: 'Tu sesión ya no pertenece a esta sala.',
      };
    }

    const runtime = buildRuntimeRoom(row);
    const timerChanged = advanceRoomTimers(runtime);
    if (!timerChanged) {
      return { action: 'noop' };
    }

    return {
      action: 'update',
      nextRow: {
        phase: runtime.phase,
        game_state: runtime.gameState,
      },
    };
  });

  if (outcome.notFound) {
    return {
      status: 404,
      payload: { ok: false, error: 'La sala ya no existe.' },
    };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
      notice: outcome.row.notice || '',
    },
  };
}

async function handleUpdateConfig(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken, gameId, configPatch } = body;

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.host_id !== playerId || row.phase !== 'lobby') {
      return {
        errorStatus: 403,
        error: 'Solo el anfitrión puede cambiar la configuración en el lobby.',
      };
    }

    const nextGameId =
      gameId && GAME_LIMITS[gameId] ? gameId : row.game_id;
    const nextConfigs = structuredClone(row.configs || DEFAULT_CONFIGS);

    if (configPatch && typeof configPatch === 'object') {
      const targetGame = gameId || nextGameId;
      nextConfigs[targetGame] = {
        ...(nextConfigs[targetGame] || DEFAULT_CONFIGS[targetGame] || {}),
        ...configPatch,
      };
    }

    return {
      action: 'update',
      nextRow: {
        game_id: nextGameId,
        configs: nextConfigs,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
    },
  };
}

async function handleStartGame(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.host_id !== playerId) {
      return {
        errorStatus: 403,
        error: 'Solo quien creó la sala puede iniciar.',
      };
    }

    const players = Array.isArray(row.players) ? row.players : [];
    const limits = GAME_LIMITS[row.game_id] || GAME_LIMITS['tutti-frutti'];

    if (players.length < limits.min) {
      return {
        errorStatus: 400,
        error: `Se necesitan al menos ${limits.min} jugadores conectados.`,
      };
    }
    if (players.length > limits.max) {
      return {
        errorStatus: 400,
        error: `${limits.label} admite hasta ${limits.max} jugadores en la sala.`,
      };
    }

    const runtime = buildRuntimeRoom(row);
    runtime.phase = 'playing';

    if (runtime.gameId === 'tutti-frutti') {
      createInitialTuttiState(runtime, runtime.configs['tutti-frutti'], null);
    } else if (runtime.gameId === 'quien-soy') {
      createInitialQuienSoyState(runtime, runtime.configs['quien-soy']);
    } else if (runtime.gameId === 'monopoly') {
      createInitialMonopolyState(runtime, runtime.configs.monopoly);
    } else if (runtime.gameId === 'adivina-pelicula') {
      createInitialPeliculaState(
        runtime,
        runtime.configs['adivina-pelicula'],
        null
      );
    } else if (runtime.gameId === 'dt-liga') {
      createInitialDtLigaState(runtime, runtime.configs['dt-liga']);
    } else if (runtime.gameId === 'el-impostor') {
      createInitialImpostorState(runtime, runtime.configs['el-impostor']);
    } else if (runtime.gameId === 'adivina-futbolista') {
      createInitialFutbolistaState(runtime, runtime.configs['adivina-futbolista']);
    }

    return {
      action: 'update',
      nextRow: {
        phase: 'playing',
        game_state: runtime.gameState,
        notice: null,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
    },
  };
}

async function handleGameAction(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken, action, data } = body;

  // Camino rápido sin bump de versión ni disparo de Realtime para borradores de Tutti Frutti
  if (action === 'draft') {
    const { data: row, error } = await supabase
      .from('rooms')
      .select('code, phase, players, game_state')
      .eq('code', code)
      .maybeSingle();

    if (error || !row) {
      return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
    }
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { status: 403, payload: { ok: false, error: 'Sesión inválida.' } };
    }
    if (
      row.phase === 'playing' &&
      row.game_state?.gameId === 'tutti-frutti' &&
      row.game_state?.phase === 'playing'
    ) {
      await supabase.rpc('set_tutti_draft', {
        p_code: code,
        p_player_id: playerId,
        p_answers: data?.answers || {},
      });
    }
    return { status: 200, payload: { ok: true, silent: true } };
  }

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.phase !== 'playing' || !row.game_state) {
      return { action: 'noop' };
    }

    const runtime = buildRuntimeRoom(row);
    const timerChanged = advanceRoomTimers(runtime);
    let actionChanged = false;

    if (runtime.gameState.gameId === 'tutti-frutti') {
      actionChanged = handleTuttiAction(runtime, playerId, action, data, null);
    } else if (runtime.gameState.gameId === 'quien-soy') {
      actionChanged = handleQuienSoyAction(runtime, playerId, action, data);
    } else if (runtime.gameState.gameId === 'monopoly') {
      actionChanged = handleMonopolyAction(runtime, playerId, action, data);
    } else if (runtime.gameState.gameId === 'adivina-pelicula') {
      actionChanged = handlePeliculaAction(runtime, playerId, action, data, null);
    } else if (runtime.gameState.gameId === 'dt-liga') {
      actionChanged = handleDtLigaAction(runtime, playerId, action, data);
    } else if (runtime.gameState.gameId === 'el-impostor') {
      actionChanged = handleImpostorAction(runtime, playerId, action, data);
    } else if (runtime.gameState.gameId === 'adivina-futbolista') {
      actionChanged = handleFutbolistaAction(runtime, playerId, action, data);
    }

    if (!timerChanged && !actionChanged) {
      return { action: 'noop' };
    }

    return {
      action: 'update',
      nextRow: {
        phase: runtime.phase,
        game_state: runtime.gameState,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
    },
  };
}

async function handleTick(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;

  let advanced = false;
  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.phase !== 'playing' || !row.game_state) {
      return { action: 'noop' };
    }

    const runtime = buildRuntimeRoom(row);
    advanced = advanceRoomTimers(runtime);
    if (!advanced) {
      return { action: 'noop' };
    }

    return {
      action: 'update',
      nextRow: {
        phase: runtime.phase,
        game_state: runtime.gameState,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: advanced
      ? { ok: true, changed: true, room: serializeRoomForClient(outcome.row, playerId) }
      : { ok: true, changed: false },
  };
}

async function handleReturnLobby(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.host_id !== playerId) {
      return {
        errorStatus: 403,
        error: 'Solo quien creó la sala puede volver al lobby.',
      };
    }

    return {
      action: 'update',
      nextRow: {
        phase: 'lobby',
        game_state: null,
        notice: null,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
    },
  };
}

async function handleLeave(supabase, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { action: 'noop' };
    }

    const players = (Array.isArray(row.players) ? row.players : []).filter(
      (p) => p.id !== playerId
    );

    if (players.length === 0) {
      if (row.is_saved) {
        return { action: 'noop' };
      }
      return { action: 'delete' };
    }

    let nextHostId = row.host_id === playerId ? players[0].id : row.host_id;
    let nextPhase = row.phase;
    let nextGameState = row.game_state;
    let nextNotice = row.notice || null;

    if (!row.is_saved && row.phase === 'playing' && players.length < 2) {
      nextPhase = 'lobby';
      nextGameState = null;
      nextNotice = 'Quedó menos de 2 jugadores en la sala. Volvieron al lobby.';
    }

    return {
      action: 'update',
      nextRow: {
        host_id: nextHostId,
        players: row.is_saved ? row.players : players,
        phase: nextPhase,
        game_state: nextGameState,
        notice: nextNotice,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 200, payload: { ok: true } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return { status: 200, payload: { ok: true } };
}

async function handleSaveRoom(supabase, req, body) {
  const code = normalizeCode(body.code);
  const { playerId, playerToken } = body;
  const authUserId = await resolveAuthUserId(supabase, req);

  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    if (!verifyPlayerInRow(row, playerId, playerToken)) {
      return { errorStatus: 403, error: 'Sesión inválida en la sala.' };
    }
    if (row.host_id !== playerId) {
      return {
        errorStatus: 403,
        error: 'Solo el anfitrión puede guardar la sala.',
      };
    }

    const gameLabel = GAME_LIMITS[row.game_id]?.label || row.game_id;
    const rawLabel = String(body.label || '').trim().slice(0, 60);
    const savedLabel = rawLabel || `${gameLabel} (${row.code})`;

    return {
      action: 'update',
      nextRow: {
        is_saved: true,
        saved_label: savedLabel,
        owner_user_id: authUserId || row.owner_user_id || null,
        notice: 'Sala guardada. Pueden retomarla más adelante con el código.',
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      room: serializeRoomForClient(outcome.row, playerId),
    },
  };
}

async function handleListSavedRooms(supabase, req) {
  const authUserId = await resolveAuthUserId(supabase, req);
  if (!authUserId) {
    return { status: 200, payload: { ok: true, rooms: [] } };
  }

  const { data, error } = await supabase
    .from('rooms')
    .select('code, game_id, phase, saved_label, players, updated_at')
    .eq('owner_user_id', authUserId)
    .eq('is_saved', true)
    .order('updated_at', { ascending: false })
    .limit(12);

  if (error || !Array.isArray(data)) {
    return { status: 200, payload: { ok: true, rooms: [] } };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      rooms: data.map((r) => ({
        code: r.code,
        gameId: r.game_id,
        gameLabel: GAME_LIMITS[r.game_id]?.label || r.game_id,
        phase: r.phase,
        savedLabel: r.saved_label || `${r.game_id} (${r.code})`,
        playersCount: Array.isArray(r.players) ? r.players.length : 0,
        playersNames: Array.isArray(r.players) ? r.players.map((p) => p.name) : [],
        updatedAt: r.updated_at,
      })),
    },
  };
}

async function handleRejoinSaved(supabase, body) {
  const code = normalizeCode(body.code);
  const playerName = String(body.playerName || '').trim().slice(0, 20);

  if (!code || code.length < 4) {
    return {
      status: 400,
      payload: { ok: false, error: 'Ingresá un código de sala válido de 4 letras.' },
    };
  }
  if (!playerName) {
    return {
      status: 400,
      payload: { ok: false, error: 'Escribí tu nombre antes de retomar.' },
    };
  }

  const { data: peek } = await supabase
    .from('rooms')
    .select('phase, is_saved')
    .eq('code', code)
    .maybeSingle();

  if (!peek) {
    return {
      status: 404,
      payload: { ok: false, error: `No encontramos ninguna sala con el código ${code}.` },
    };
  }

  if (peek.phase === 'lobby') {
    return handleJoin(supabase, body);
  }

  if (!peek.is_saved) {
    return {
      status: 409,
      payload: {
        ok: false,
        error: 'Esa sala ya tiene una partida en curso. Esperá a que vuelvan al lobby.',
      },
    };
  }

  let matchedPlayer = null;
  const outcome = await mutateRoomWithRetry(supabase, code, (row) => {
    const players = Array.isArray(row.players) ? [...row.players] : [];
    const idx = players.findIndex(
      (p) => p.name.toLowerCase() === playerName.toLowerCase()
    );
    if (idx === -1) {
      const names = players.map((p) => p.name).join(', ');
      return {
        errorStatus: 404,
        error: `Para retomar esta partida guardada usá exactamente tu nombre anterior (${names}).`,
      };
    }

    const refreshedToken = crypto.randomUUID();
    players[idx] = { ...players[idx], token: refreshedToken };
    matchedPlayer = players[idx];

    return {
      action: 'update',
      nextRow: {
        players,
        notice: `${matchedPlayer.name} retomó su lugar en la sala.`,
      },
    };
  });

  if (outcome.notFound) {
    return { status: 404, payload: { ok: false, error: 'La sala no existe.' } };
  }
  if (outcome.payload) {
    return { status: outcome.status, payload: outcome.payload };
  }

  return {
    status: 200,
    payload: {
      ok: true,
      code,
      playerId: matchedPlayer.id,
      playerToken: matchedPlayer.token,
      room: serializeRoomForClient(outcome.row, matchedPlayer.id),
    },
  };
}

export async function handleRoomsRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const supabase = getAdminSupabase();
    sendJson(res, 200, {
      ok: true,
      mode: 'supabase',
      configured: Boolean(supabase),
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Método no permitido.' });
    return;
  }

  const supabase = getAdminSupabase();
  if (!supabase) {
    sendJson(res, 503, {
      ok: false,
      error:
        'Falta configurar SUPABASE_SERVICE_ROLE_KEY en .env.local o en Vercel.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const op = String(body.op || '').trim();
    let result;

    if (op === 'create') {
      result = await handleCreate(supabase, body);
    } else if (op === 'join') {
      result = await handleJoin(supabase, body);
    } else if (op === 'rejoin_saved') {
      result = await handleRejoinSaved(supabase, body);
    } else if (op === 'state') {
      result = await handleState(supabase, body);
    } else if (op === 'update_config') {
      result = await handleUpdateConfig(supabase, body);
    } else if (op === 'start_game') {
      result = await handleStartGame(supabase, body);
    } else if (op === 'game_action') {
      result = await handleGameAction(supabase, body);
    } else if (op === 'tick') {
      result = await handleTick(supabase, body);
    } else if (op === 'return_lobby') {
      result = await handleReturnLobby(supabase, body);
    } else if (op === 'save_room') {
      result = await handleSaveRoom(supabase, req, body);
    } else if (op === 'list_saved_rooms') {
      result = await handleListSavedRooms(supabase, req);
    } else if (op === 'leave') {
      result = await handleLeave(supabase, body);
    } else {
      result = {
        status: 400,
        payload: { ok: false, error: `Operación desconocida: ${op}` },
      };
    }

    sendJson(res, result.status, result.payload);
  } catch (err) {
    console.error('[api/rooms] error:', err);
    sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Error interno en el servidor de salas.',
    });
  }
}
