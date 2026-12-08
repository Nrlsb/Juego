import {
  MOVIES,
  MOVIE_CATEGORIES,
} from '../../src/games/adivina-pelicula/data/movies.js';
import {
  buildMovieHints,
  buildMultipleChoiceOptions,
  calculateMoviePoints,
  filterMoviesByConfig,
  getMediaType,
  isCorrectMovieGuess,
  shuffleMovies,
} from '../../src/games/adivina-pelicula/engine/movieEngine.js';

const HINT_INTERVAL_MS = 14000;
const FINAL_GUESS_WINDOW_MS = 15000;
const MAX_TEXT_ATTEMPTS = 3;

export function clearPeliculaTimer(room) {
  if (room?.gameTimer) {
    clearTimeout(room.gameTimer);
    room.gameTimer = null;
  }
}

function getCategoryLabel(categoryId) {
  return MOVIE_CATEGORIES.find((c) => c.id === categoryId)?.label || 'Cine';
}

function scheduleNextHintOrReveal(room, broadcastRoom) {
  clearPeliculaTimer(room);
  const state = room.gameState;
  if (!state || state.phase !== 'playing' || state.roundPhase !== 'guessing') {
    return;
  }

  const waitMs =
    state.hintsRevealed < 5 ? HINT_INTERVAL_MS : FINAL_GUESS_WINDOW_MS;
  state.nextHintAt = Date.now() + waitMs;

  if (typeof broadcastRoom === 'function') {
    room.gameTimer = setTimeout(() => {
      const current = room.gameState;
      if (!current || current.phase !== 'playing' || current.roundPhase !== 'guessing') {
        return;
      }

      if (current.hintsRevealed < 5) {
        current.hintsRevealed += 1;
        scheduleNextHintOrReveal(room, broadcastRoom);
      } else {
        revealCurrentRound(room);
      }
      broadcastRoom(room);
    }, waitMs);
  }
}

export function advancePeliculaTimers(room, now = Date.now()) {
  const state = room?.gameState;
  if (
    !state ||
    state.gameId !== 'adivina-pelicula' ||
    state.phase !== 'playing' ||
    state.roundPhase !== 'guessing' ||
    !state.nextHintAt
  ) {
    return false;
  }

  let changed = false;
  while (
    state.phase === 'playing' &&
    state.roundPhase === 'guessing' &&
    state.nextHintAt &&
    now >= state.nextHintAt
  ) {
    changed = true;
    if (state.hintsRevealed < 5) {
      state.hintsRevealed += 1;
      const nextWait =
        state.hintsRevealed < 5 ? HINT_INTERVAL_MS : FINAL_GUESS_WINDOW_MS;
      state.nextHintAt = state.nextHintAt + nextWait;
    } else {
      revealCurrentRound(room);
      break;
    }
  }
  return changed;
}

function revealCurrentRound(room) {
  clearPeliculaTimer(room);
  const state = room.gameState;
  if (!state || state.roundPhase === 'reveal') return;
  state.roundPhase = 'reveal';
  state.nextHintAt = null;
  state.hintsRevealed = 5;
}

function startPeliculaRound(room, broadcastRoom) {
  clearPeliculaTimer(room);
  const state = room.gameState;
  const movie = state.deck[state.roundIndex];
  if (!movie) {
    state.phase = 'finished';
    return;
  }

  state.currentMovie = movie;
  state.choices =
    state.answerMode === 'choices'
      ? buildMultipleChoiceOptions(movie, MOVIES, 4)
      : [];
  state.hintsRevealed = 1;
  state.roundPhase = 'guessing';
  state.solvedOrder = [];

  state.playerRoundState = {};
  for (const player of state.players) {
    state.playerRoundState[player.id] = {
      attemptsLeft: state.answerMode === 'choices' ? 1 : MAX_TEXT_ATTEMPTS,
      done: false,
      guessed: false,
      roundPoints: 0,
      speedBonus: 0,
      feedback: '',
      pickedChoiceId: null,
    };
  }

  scheduleNextHintOrReveal(room, broadcastRoom);
}

export function createInitialPeliculaState(room, config = {}, broadcastRoom) {
  const rounds = Math.min(12, Math.max(3, Number(config.rounds) || 5));
  const answerMode = config.answerMode === 'choices' ? 'choices' : 'text';
  const mediaType = ['all', 'movie', 'series'].includes(config.mediaType)
    ? config.mediaType
    : 'all';
  const era = ['all', 'recent', 'classic'].includes(config.era) ? config.era : 'all';
  const categoryIds =
    Array.isArray(config.categoryIds) && config.categoryIds.length > 0
      ? config.categoryIds
      : MOVIE_CATEGORIES.map((c) => c.id);

  const filtered = filterMoviesByConfig(MOVIES, { categoryIds, era, mediaType });
  const pool = shuffleMovies(filtered);
  const deck = [];
  for (let i = 0; i < rounds; i += 1) {
    deck.push(pool[i % pool.length]);
  }

  const totalScores = {};
  for (const p of room.players) {
    totalScores[p.id] = 0;
  }

  room.gameState = {
    gameId: 'adivina-pelicula',
    phase: 'playing',
    totalRounds: rounds,
    roundIndex: 0,
    answerMode,
    mediaType,
    era,
    categoryIds,
    players: room.players.map((p) => ({ id: p.id, name: p.name })),
    deck,
    currentMovie: null,
    choices: [],
    hintsRevealed: 1,
    roundPhase: 'guessing',
    nextHintAt: null,
    solvedOrder: [],
    playerRoundState: {},
    totalScores,
    history: [],
  };

  startPeliculaRound(room, broadcastRoom);
}

export function handlePeliculaAction(
  room,
  playerId,
  action,
  payload = {},
  broadcastRoom
) {
  const state = room.gameState;
  if (!state) return false;

  const isHost = room.hostId === playerId;

  if (action === 'rematch' && state.phase === 'finished') {
    if (!isHost) return false;
    createInitialPeliculaState(
      room,
      {
        rounds: state.totalRounds,
        answerMode: state.answerMode,
        mediaType: state.mediaType,
        era: state.era,
        categoryIds: state.categoryIds,
      },
      broadcastRoom
    );
    return true;
  }

  if (state.phase !== 'playing') return false;

  if (action === 'submit_guess' && state.roundPhase === 'guessing') {
    const pState = state.playerRoundState[playerId];
    if (!pState || pState.done) return false;

    const movie = state.currentMovie;
    let isHit = false;
    let wrongLabel = '';

    if (state.answerMode === 'choices') {
      const choiceId = String(payload.movieId || '');
      if (!choiceId) return false;
      pState.pickedChoiceId = choiceId;
      isHit = choiceId === movie.id;
    } else {
      const guessText = String(payload.guess || '').trim();
      if (!guessText) return false;
      isHit = isCorrectMovieGuess(guessText, movie);
      wrongLabel = guessText;
    }

    if (isHit) {
      const solveRank = state.solvedOrder.length;
      const speedBonus = solveRank === 0 ? 20 : solveRank === 1 ? 10 : 0;
      const pts = calculateMoviePoints({
        guessed: true,
        hintsRevealed: state.hintsRevealed,
        speedBonus,
      });

      state.solvedOrder.push(playerId);
      pState.done = true;
      pState.guessed = true;
      pState.roundPoints = pts;
      pState.speedBonus = speedBonus;
      pState.feedback =
        speedBonus > 0
          ? `¡Adivinaste! +${pts} pts (incluye +${speedBonus} por rapidez).`
          : `¡Adivinaste! +${pts} pts.`;

      state.totalScores[playerId] = (state.totalScores[playerId] || 0) + pts;
    } else {
      pState.attemptsLeft -= 1;
      if (pState.attemptsLeft <= 0) {
        pState.done = true;
        pState.guessed = false;
        pState.roundPoints = 0;
        pState.feedback = 'Sin intentos restantes para esta película.';
      } else {
        pState.feedback = `No era "${wrongLabel}". Te quedan ${pState.attemptsLeft} ${
          pState.attemptsLeft === 1 ? 'intento' : 'intentos'
        }.`;
      }
    }

    const everyoneDone = state.players.every(
      (p) => state.playerRoundState[p.id]?.done
    );
    if (everyoneDone) {
      revealCurrentRound(room);
    }

    return true;
  }

  if (action === 'unlock_hint' && isHost && state.roundPhase === 'guessing') {
    if (state.hintsRevealed < 5) {
      state.hintsRevealed += 1;
      scheduleNextHintOrReveal(room, broadcastRoom);
      return true;
    }
    return false;
  }

  if (action === 'force_reveal' && isHost && state.roundPhase === 'guessing') {
    revealCurrentRound(room);
    return true;
  }

  if (action === 'next_round' && isHost && state.roundPhase === 'reveal') {
    const movie = state.currentMovie;
    state.history.push({
      roundNumber: state.roundIndex + 1,
      movieId: movie.id,
      movieTitle: movie.title,
      movieYear: movie.year,
      emojis: movie.emojis,
      winners: state.players
        .filter((p) => state.playerRoundState[p.id]?.guessed)
        .map((p) => ({
          id: p.id,
          name: p.name,
          points: state.playerRoundState[p.id]?.roundPoints || 0,
        })),
    });

    if (state.roundIndex + 1 < state.totalRounds) {
      state.roundIndex += 1;
      startPeliculaRound(room, broadcastRoom);
    } else {
      clearPeliculaTimer(room);
      state.phase = 'finished';
    }
    return true;
  }

  return false;
}

export function serializePeliculaForPlayer(state, viewerId) {
  if (!state) return null;

  const movie = state.currentMovie;
  const viewerRound = state.playerRoundState?.[viewerId] || null;
  const canSeeReveal =
    state.phase === 'finished' ||
    state.roundPhase === 'reveal' ||
    Boolean(viewerRound?.guessed);

  const unlockedHints = movie
    ? buildMovieHints(movie).slice(0, state.hintsRevealed)
    : [];

  return {
    gameId: state.gameId,
    phase: state.phase,
    roundPhase: state.roundPhase,
    roundNumber: state.roundIndex + 1,
    totalRounds: state.totalRounds,
    answerMode: state.answerMode,
    hintsRevealed: state.hintsRevealed,
    nextHintAt: state.nextHintAt,
    mediaType: movie ? getMediaType(movie) : 'movie',
    categoryLabel: movie ? getCategoryLabel(movie.category) : 'Cine',
    emojis: movie?.emojis || '',
    unlockedHints,
    choices: state.answerMode === 'choices' ? state.choices : [],
    revealedMovie: canSeeReveal && movie
      ? {
          id: movie.id,
          mediaType: getMediaType(movie),
          title: movie.title,
          year: movie.year,
          genre: movie.genre,
          emojis: movie.emojis,
          synopsis: movie.synopsis,
          director: movie.director,
          castOrCharacters: movie.castOrCharacters,
          trivia: movie.trivia,
        }
      : null,
    myRoundState: viewerRound,
    playersStatus: state.players.map((p) => {
      const rs = state.playerRoundState?.[p.id] || {};
      return {
        id: p.id,
        name: p.name,
        done: Boolean(rs.done),
        guessed: Boolean(rs.guessed),
        roundPoints: rs.roundPoints || 0,
        totalPoints: state.totalScores?.[p.id] || 0,
      };
    }),
    history: state.history,
  };
}
