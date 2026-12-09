import {
  IMPOSTOR_CATEGORIES,
  normalizeImpostorWord,
  pickImpostorWord,
} from '../../src/games/impostor/data/words.js';

export function createInitialImpostorState(room, config = {}) {
  const players = room.players.map((p) => ({ id: p.id, name: p.name }));
  const requestedImpostors = Number(config.impostorsCount) === 2 ? 2 : 1;
  const impostorsCount = players.length >= 6 ? requestedImpostors : 1;
  const showCategoryToImpostor = config.showCategoryToImpostor !== false;
  const categoryIds =
    Array.isArray(config.categoryIds) && config.categoryIds.length > 0
      ? config.categoryIds
      : IMPOSTOR_CATEGORIES.map((c) => c.id);

  const indices = players.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const impostorIds = indices
    .slice(0, impostorsCount)
    .map((idx) => players[idx].id);

  const secret = pickImpostorWord(categoryIds);

  room.gameState = {
    gameId: 'el-impostor',
    phase: 'clues', // 'clues' | 'voting' | 'impostor_guess' | 'finished'
    impostorsCount,
    showCategoryToImpostor,
    categoryIds,
    categoryLabel: secret.categoryLabel,
    secretWord: secret.word,
    players,
    impostorIds,
    cluesByPlayer: {},
    votesByPlayer: {},
    eliminatedIds: [],
    winner: '',
    summary: '',
  };
}

function tallyVotes(state) {
  const counts = {};
  for (const targetId of Object.values(state.votesByPlayer)) {
    counts[targetId] = (counts[targetId] || 0) + 1;
  }

  let topCount = 0;
  let leaders = [];
  for (const [id, count] of Object.entries(counts)) {
    if (count > topCount) {
      topCount = count;
      leaders = [id];
    } else if (count === topCount) {
      leaders.push(id);
    }
  }

  if (leaders.length !== 1) {
    state.winner = 'impostors';
    state.phase = 'finished';
    state.summary =
      'Hubo empate en la votación. Nadie fue expulsado y ¡el Impostor ganó!';
    return;
  }

  const accusedId = leaders[0];
  const accused = state.players.find((p) => p.id === accusedId);
  const isImp = state.impostorIds.includes(accusedId);

  if (!isImp) {
    state.winner = 'impostors';
    state.phase = 'finished';
    state.summary = `Expulsaron a ${accused?.name || 'un inocente'}, que no era impostor. ¡Gana el Impostor!`;
    return;
  }

  state.eliminatedIds.push(accusedId);
  const remainingImpostors = state.impostorIds.filter(
    (id) => !state.eliminatedIds.includes(id)
  );

  if (remainingImpostors.length > 0) {
    state.votesByPlayer = {};
    state.cluesByPlayer = {};
    state.phase = 'clues';
    state.summary = `¡Atraparon a ${accused?.name}! Todavía queda ${remainingImpostors.length} impostor escondido.`;
    return;
  }

  state.phase = 'impostor_guess';
  state.summary = `¡Descubrieron a ${accused?.name}! Tiene 1 intento para adivinar la palabra secreta y robar la partida.`;
}

export function handleImpostorAction(room, playerId, action, payload = {}) {
  const state = room.gameState;
  if (!state) return false;
  const isHost = room.hostId === playerId;
  const activePlayers = state.players.filter(
    (p) => !state.eliminatedIds.includes(p.id)
  );
  const isAlive = activePlayers.some((p) => p.id === playerId);

  if (action === 'rematch' && state.phase === 'finished') {
    if (!isHost) return false;
    createInitialImpostorState(room, {
      impostorsCount: state.impostorsCount,
      showCategoryToImpostor: state.showCategoryToImpostor,
      categoryIds: state.categoryIds,
    });
    return true;
  }

  if (action === 'submit_clue' && state.phase === 'clues' && isAlive) {
    const text = String(payload.clue || '').trim().slice(0, 40);
    if (!text) return false;
    state.cluesByPlayer[playerId] = text;

    const allSent = activePlayers.every((p) => Boolean(state.cluesByPlayer[p.id]));
    if (allSent) {
      state.phase = 'voting';
    }
    return true;
  }

  if (action === 'start_voting' && state.phase === 'clues' && isHost) {
    state.phase = 'voting';
    return true;
  }

  if (action === 'cast_vote' && state.phase === 'voting' && isAlive) {
    const targetId = String(payload.targetId || '');
    if (
      !targetId ||
      targetId === playerId ||
      !activePlayers.some((p) => p.id === targetId)
    ) {
      return false;
    }

    state.votesByPlayer[playerId] = targetId;
    const allVoted = activePlayers.every((p) => Boolean(state.votesByPlayer[p.id]));
    if (allVoted) {
      tallyVotes(state);
    }
    return true;
  }

  if (action === 'finish_voting' && state.phase === 'voting' && isHost) {
    tallyVotes(state);
    return true;
  }

  if (action === 'impostor_guess' && state.phase === 'impostor_guess') {
    if (!state.impostorIds.includes(playerId)) return false;
    const guess = String(payload.guess || '').trim();
    if (!guess) return false;

    const hit =
      normalizeImpostorWord(guess) === normalizeImpostorWord(state.secretWord);
    state.winner = hit ? 'impostors' : 'civilians';
    state.phase = 'finished';
    state.summary = hit
      ? `¡El impostor adivinó "${state.secretWord}" y se llevó la victoria!`
      : `El impostor dijo "${guess}" y falló. La palabra era "${state.secretWord}". ¡Ganan los inocentes!`;
    return true;
  }

  return false;
}

export function serializeImpostorForPlayer(state, viewerId) {
  if (!state) return null;
  const isImpostor = state.impostorIds.includes(viewerId);
  const revealAll = state.phase === 'finished';
  const revealImpostors =
    revealAll || state.phase === 'impostor_guess';

  return {
    gameId: state.gameId,
    phase: state.phase,
    impostorsCount: state.impostorsCount,
    showCategoryToImpostor: state.showCategoryToImpostor,
    categoryLabel:
      !isImpostor || state.showCategoryToImpostor || revealAll
        ? state.categoryLabel
        : null,
    myRole: isImpostor ? 'impostor' : 'civilian',
    secretWord: !isImpostor || revealAll ? state.secretWord : null,
    players: state.players,
    eliminatedIds: state.eliminatedIds,
    cluesByPlayer: state.cluesByPlayer,
    votedPlayerIds: Object.keys(state.votesByPlayer),
    myVote: state.votesByPlayer[viewerId] || null,
    votesByPlayer: revealAll ? state.votesByPlayer : null,
    impostorIds: revealImpostors
      ? state.impostorIds
      : isImpostor
        ? state.impostorIds
        : [],
    winner: state.winner,
    summary: state.summary,
  };
}
