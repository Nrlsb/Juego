import fs from 'node:fs';
import path from 'node:path';
import { normalizeCountryData } from '../../src/games/dt-liga/engine/squadBuilder.js';
import {
  evaluatePlayerGuess,
  flattenCountriesToPlayers,
  getSecretCandidates,
} from '../../src/games/adivina-futbolista/engine/futbolistaEngine.js';

const COUNTRY_CODES = [
  'arg',
  'bra',
  'mex',
  'col',
  'chi',
  'usa',
  'eng',
  'esp',
  'ita',
  'ger',
  'fra',
  'ned',
  'sco',
];

let cachedPlayers = null;

function loadAllPlayersCatalog() {
  if (cachedPlayers) return cachedPlayers;
  const countries = [];

  for (const code of COUNTRY_CODES) {
    const candidates = [
      new URL(`../../public/data/futbol/countries/${code}.json`, import.meta.url),
      path.resolve(process.cwd(), 'public', 'data', 'futbol', 'countries', `${code}.json`),
    ];
    for (const target of candidates) {
      try {
        if (fs.existsSync(target)) {
          const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
          countries.push(normalizeCountryData(raw));
          break;
        }
      } catch {
        // Probar siguiente ruta
      }
    }
  }

  cachedPlayers = flattenCountriesToPlayers(countries);
  return cachedPlayers;
}

const MAX_ATTEMPTS = 6;

function startRound(state) {
  const target = state.deck[state.roundIndex];
  if (!target) {
    state.phase = 'finished';
    return;
  }

  state.currentTarget = target;
  state.roundPhase = 'guessing';
  state.solvedOrder = [];
  state.playerRoundState = {};

  for (const p of state.players) {
    state.playerRoundState[p.id] = {
      guesses: [],
      done: false,
      guessed: false,
      roundPoints: 0,
    };
  }
}

export function createInitialFutbolistaState(room, config = {}) {
  const rounds = Math.min(10, Math.max(3, Number(config.rounds) || 5));
  const region = ['all', 'america', 'europe'].includes(config.region)
    ? config.region
    : 'all';

  const catalog = loadAllPlayersCatalog();
  const candidates = getSecretCandidates(catalog, { region });
  const pool = [...candidates];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const deck = [];
  for (let i = 0; i < rounds; i += 1) {
    deck.push(pool[i % pool.length]);
  }

  const totalScores = {};
  for (const p of room.players) {
    totalScores[p.id] = 0;
  }

  room.gameState = {
    gameId: 'adivina-futbolista',
    phase: 'playing',
    totalRounds: rounds,
    roundIndex: 0,
    region,
    players: room.players.map((p) => ({ id: p.id, name: p.name })),
    deck,
    currentTarget: null,
    roundPhase: 'guessing',
    solvedOrder: [],
    playerRoundState: {},
    totalScores,
    history: [],
  };

  startRound(room.gameState);
}

export function handleFutbolistaAction(room, playerId, action, payload = {}) {
  const state = room.gameState;
  if (!state) return false;
  const isHost = room.hostId === playerId;

  if (action === 'rematch' && state.phase === 'finished') {
    if (!isHost) return false;
    createInitialFutbolistaState(room, {
      rounds: state.totalRounds,
      region: state.region,
    });
    return true;
  }

  if (state.phase !== 'playing') return false;

  if (action === 'submit_guess' && state.roundPhase === 'guessing') {
    const pState = state.playerRoundState[playerId];
    if (!pState || pState.done) return false;

    const guessId = String(payload.playerId || '');
    if (!guessId) return false;
    if (pState.guesses.some((g) => g.guess.id === guessId)) return false;

    const catalog = loadAllPlayersCatalog();
    const guessedPlayer = catalog.find((p) => p.id === guessId);
    if (!guessedPlayer) return false;

    const ev = evaluatePlayerGuess(guessedPlayer, state.currentTarget);
    pState.guesses.push(ev);

    if (ev.isExactPlayer) {
      const rank = state.solvedOrder.length;
      const speedBonus = rank === 0 ? 20 : rank === 1 ? 10 : 0;
      const pts = Math.max(25, 120 - (pState.guesses.length - 1) * 15) + speedBonus;
      state.solvedOrder.push(playerId);
      pState.done = true;
      pState.guessed = true;
      pState.roundPoints = pts;
      state.totalScores[playerId] = (state.totalScores[playerId] || 0) + pts;
    } else if (pState.guesses.length >= MAX_ATTEMPTS) {
      pState.done = true;
      pState.guessed = false;
      pState.roundPoints = 0;
    }

    const everyoneDone = state.players.every(
      (p) => state.playerRoundState[p.id]?.done
    );
    if (everyoneDone) {
      state.roundPhase = 'reveal';
    }
    return true;
  }

  if (action === 'force_reveal' && isHost && state.roundPhase === 'guessing') {
    state.roundPhase = 'reveal';
    return true;
  }

  if (action === 'next_round' && isHost && state.roundPhase === 'reveal') {
    const t = state.currentTarget;
    state.history.push({
      roundNumber: state.roundIndex + 1,
      playerName: t.name,
      clubName: t.clubName,
      countryFlag: t.countryFlag,
      winners: state.players
        .filter((p) => state.playerRoundState[p.id]?.guessed)
        .map((p) => p.name),
    });

    if (state.roundIndex + 1 < state.totalRounds) {
      state.roundIndex += 1;
      startRound(state);
    } else {
      state.phase = 'finished';
    }
    return true;
  }

  return false;
}

export function serializeFutbolistaForPlayer(state, viewerId) {
  if (!state) return null;
  const myState = state.playerRoundState?.[viewerId] || {
    guesses: [],
    done: false,
    guessed: false,
    roundPoints: 0,
  };
  const canSeeTarget =
    state.phase === 'finished' ||
    state.roundPhase === 'reveal' ||
    Boolean(myState.done);

  return {
    gameId: state.gameId,
    phase: state.phase,
    roundPhase: state.roundPhase,
    roundNumber: state.roundIndex + 1,
    totalRounds: state.totalRounds,
    region: state.region,
    myRoundState: myState,
    revealedTarget: canSeeTarget ? state.currentTarget : null,
    playersStatus: state.players.map((p) => {
      const ps = state.playerRoundState?.[p.id] || {};
      return {
        id: p.id,
        name: p.name,
        attempts: ps.guesses?.length || 0,
        done: Boolean(ps.done),
        guessed: Boolean(ps.guessed),
        roundPoints: ps.roundPoints || 0,
        totalPoints: state.totalScores?.[p.id] || 0,
      };
    }),
    history: state.history,
  };
}
