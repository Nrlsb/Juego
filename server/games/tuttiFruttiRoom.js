import {
  DEFAULT_CATEGORIES,
  HARD_LETTERS,
  STANDARD_LETTERS,
} from '../../src/games/tutti-frutti/data/categories.js';
import { computeRoundScores } from '../../src/games/tutti-frutti/engine/scoring.js';

export function clearTuttiTimer(room) {
  if (room?.gameTimer) {
    clearTimeout(room.gameTimer);
    room.gameTimer = null;
  }
}

function pickNextLetter(state) {
  const pool = state.includeHardLetters
    ? [...STANDARD_LETTERS, ...HARD_LETTERS]
    : [...STANDARD_LETTERS];
  const remaining = pool.filter((l) => !state.usedLetters.includes(l));
  const candidates = remaining.length > 0 ? remaining : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function moveToReview(room, reasonText) {
  clearTuttiTimer(room);
  const state = room.gameState;
  if (!state || state.phase !== 'playing') return;

  const roundScoring = computeRoundScores(
    state.players,
    state.categories,
    state.currentLetter,
    state.draftsByPlayer,
    state.manualOverrides
  );

  state.phase = 'review';
  state.endsAt = null;
  state.bastaCallerName = reasonText;
  state.roundScoring = roundScoring;
}

export function startTuttiRound(room, broadcastRoom) {
  clearTuttiTimer(room);
  const state = room.gameState;
  const letter = pickNextLetter(state);

  state.currentLetter = letter;
  if (!state.usedLetters.includes(letter)) {
    state.usedLetters.push(letter);
  }
  state.draftsByPlayer = {};
  state.players.forEach((p) => {
    state.draftsByPlayer[p.id] = {};
  });
  state.manualOverrides = {};
  state.roundScoring = null;
  state.bastaCallerName = '';
  state.phase = 'playing';

  if (state.turnSeconds > 0) {
    state.endsAt = Date.now() + state.turnSeconds * 1000;
    if (typeof broadcastRoom === 'function') {
      room.gameTimer = setTimeout(() => {
        if (room.gameState?.phase === 'playing') {
          moveToReview(room, 'Se acabó el tiempo');
          broadcastRoom(room);
        }
      }, state.turnSeconds * 1000);
    }
  } else {
    state.endsAt = null;
  }
}

export function advanceTuttiTimers(room, now = Date.now()) {
  const state = room?.gameState;
  if (
    !state ||
    state.gameId !== 'tutti-frutti' ||
    state.phase !== 'playing' ||
    !state.endsAt
  ) {
    return false;
  }
  if (now >= state.endsAt) {
    moveToReview(room, 'Se acabó el tiempo');
    return true;
  }
  return false;
}

export function createInitialTuttiState(room, config = {}, broadcastRoom) {
  const rounds = Number(config.rounds) || 5;
  const turnSeconds =
    config.turnSeconds === undefined ? 60 : Number(config.turnSeconds);
  const includeHardLetters = Boolean(config.includeHardLetters);

  const selectedIds =
    Array.isArray(config.categoryIds) && config.categoryIds.length >= 3
      ? config.categoryIds
      : DEFAULT_CATEGORIES.filter((c) => c.defaultSelected).map((c) => c.id);

  const categories = selectedIds
    .map((id) => DEFAULT_CATEGORIES.find((c) => c.id === id))
    .filter(Boolean);

  room.gameState = {
    gameId: 'tutti-frutti',
    phase: 'playing',
    totalRounds: rounds,
    turnSeconds,
    includeHardLetters,
    roundNumber: 1,
    usedLetters: [],
    currentLetter: 'A',
    endsAt: null,
    bastaCallerName: '',
    categories,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      type: 'human',
    })),
    draftsByPlayer: {},
    manualOverrides: {},
    roundScoring: null,
    roundHistory: [],
  };

  startTuttiRound(room, broadcastRoom);
}

export function handleTuttiAction(room, playerId, action, payload = {}, broadcastRoom) {
  const state = room.gameState;
  if (!state) return false;
  const player = room.players.find((p) => p.id === playerId);
  if (!player) return false;

  if (action === 'draft' && state.phase === 'playing') {
    state.draftsByPlayer[playerId] = {
      ...(state.draftsByPlayer[playerId] || {}),
      ...(payload.answers || {}),
    };
    return false; // No hace falta re-emitir a toda la sala por cada tecla
  }

  if (action === 'basta' && state.phase === 'playing') {
    if (payload.answers) {
      state.draftsByPlayer[playerId] = {
        ...(state.draftsByPlayer[playerId] || {}),
        ...payload.answers,
      };
    }
    moveToReview(room, `${player.name} gritó ¡BASTA!`);
    return true;
  }

  if (action === 'toggle_override' && state.phase === 'review') {
    const { cellKey, approve } = payload;
    if (!cellKey) return false;
    state.manualOverrides[cellKey] = Boolean(approve);
    state.roundScoring = computeRoundScores(
      state.players,
      state.categories,
      state.currentLetter,
      state.draftsByPlayer,
      state.manualOverrides
    );
    return true;
  }

  if (action === 'confirm_round' && state.phase === 'review') {
    if (room.hostId !== playerId) return false;
    state.roundHistory.push({
      roundNumber: state.roundNumber,
      letter: state.currentLetter,
      totalsByPlayer: state.roundScoring?.totalsByPlayer || {},
    });
    state.phase =
      state.roundNumber >= state.totalRounds ? 'finished' : 'scoreboard';
    return true;
  }

  if (action === 'next_round' && state.phase === 'scoreboard') {
    if (room.hostId !== playerId) return false;
    state.roundNumber += 1;
    startTuttiRound(room, broadcastRoom);
    return true;
  }

  if (action === 'rematch' && state.phase === 'finished') {
    if (room.hostId !== playerId) return false;
    state.roundNumber = 1;
    state.usedLetters = [];
    state.roundHistory = [];
    state.players = room.players.map((p) => ({
      id: p.id,
      name: p.name,
      type: 'human',
    }));
    startTuttiRound(room, broadcastRoom);
    return true;
  }

  return false;
}

export function serializeTuttiForPlayer(state, playerId) {
  if (!state) return null;
  const { draftsByPlayer, ...rest } = state;

  if (state.phase === 'playing') {
    return {
      ...rest,
      myDraft: draftsByPlayer[playerId] || {},
    };
  }

  return {
    ...rest,
    myDraft: draftsByPlayer[playerId] || {},
  };
}
