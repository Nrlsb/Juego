import {
  CHARACTERS,
  CHARACTER_CATEGORIES,
} from '../../src/games/quien-soy/data/characters.js';
import {
  calculateClassicPoints,
  isCorrectGuess,
  shuffleCards,
} from '../../src/games/quien-soy/engine/matching.js';

function getCategoryLabel(categoryId) {
  return (
    CHARACTER_CATEGORIES.find((c) => c.id === categoryId)?.label || 'Personaje'
  );
}

export function createInitialQuienSoyState(room, config = {}) {
  const roundsPerPlayer = Math.min(2, Math.max(1, Number(config.roundsPerPlayer) || 1));
  const categoryIds =
    Array.isArray(config.categoryIds) && config.categoryIds.length > 0
      ? config.categoryIds
      : CHARACTER_CATEGORIES.map((c) => c.id);

  const filtered = CHARACTERS.filter((c) => categoryIds.includes(c.category));
  const deck = shuffleCards(filtered.length > 0 ? filtered : CHARACTERS);

  const turns = [];
  let cursor = 0;

  for (let round = 0; round < roundsPerPlayer; round += 1) {
    for (const p of room.players) {
      const card = deck[cursor % deck.length];
      cursor += 1;
      turns.push({
        key: `qs_${round}_${p.id}`,
        playerId: p.id,
        playerName: p.name,
        card,
        categoryLabel: getCategoryLabel(card.category),
        hintsUsed: 0,
        attemptsLeft: 3,
        feedback: '',
        revealed: false,
        guessed: false,
        points: 0,
      });
    }
  }

  room.gameState = {
    gameId: 'quien-soy',
    phase: 'playing',
    roundsPerPlayer,
    categoryIds,
    players: room.players.map((p) => ({ id: p.id, name: p.name })),
    turns,
    turnIndex: 0,
    history: [],
  };
}

export function handleQuienSoyAction(room, playerId, action, payload = {}) {
  const state = room.gameState;
  if (!state) return false;

  if (action === 'rematch' && state.phase === 'finished') {
    if (room.hostId !== playerId) return false;
    createInitialQuienSoyState(room, {
      roundsPerPlayer: state.roundsPerPlayer,
      categoryIds: state.categoryIds,
    });
    return true;
  }

  if (state.phase !== 'playing') return false;
  const currentTurn = state.turns[state.turnIndex];
  if (!currentTurn) return false;

  const isActivePlayer = currentTurn.playerId === playerId;
  const isHost = room.hostId === playerId;

  if (action === 'request_hint' && isActivePlayer && !currentTurn.revealed) {
    const maxHints = currentTurn.card.hints?.length || 0;
    if (currentTurn.hintsUsed < maxHints) {
      currentTurn.hintsUsed += 1;
      return true;
    }
    return false;
  }

  if (action === 'guess' && isActivePlayer && !currentTurn.revealed) {
    const guessText = String(payload.guess || '').trim();
    if (!guessText) return false;

    if (isCorrectGuess(guessText, currentTurn.card)) {
      const points = calculateClassicPoints({
        guessed: true,
        hintsUsed: currentTurn.hintsUsed,
      });
      currentTurn.revealed = true;
      currentTurn.guessed = true;
      currentTurn.points = points;
      currentTurn.feedback = `¡Correcto! Era ${currentTurn.card.name}.`;
      return true;
    }

    currentTurn.attemptsLeft -= 1;
    if (currentTurn.attemptsLeft <= 0) {
      currentTurn.revealed = true;
      currentTurn.guessed = false;
      currentTurn.points = 0;
      currentTurn.feedback = `Sin intentos restantes. Era ${currentTurn.card.name}.`;
    } else {
      currentTurn.feedback = `No era "${guessText}". Quedan ${currentTurn.attemptsLeft} intentos.`;
    }
    return true;
  }

  if (action === 'mark_guessed' && isActivePlayer && !currentTurn.revealed) {
    const points = calculateClassicPoints({
      guessed: true,
      hintsUsed: currentTurn.hintsUsed,
    });
    currentTurn.revealed = true;
    currentTurn.guessed = true;
    currentTurn.points = points;
    currentTurn.feedback = `¡Confirmado! Era ${currentTurn.card.name}.`;
    return true;
  }

  if (action === 'give_up' && isActivePlayer && !currentTurn.revealed) {
    currentTurn.revealed = true;
    currentTurn.guessed = false;
    currentTurn.points = 0;
    currentTurn.feedback = `Se rindió. Era ${currentTurn.card.name}.`;
    return true;
  }

  if (action === 'next_turn' && currentTurn.revealed && (isActivePlayer || isHost)) {
    state.history.push({
      playerId: currentTurn.playerId,
      playerName: currentTurn.playerName,
      cardName: currentTurn.card.name,
      categoryLabel: currentTurn.categoryLabel,
      guessed: currentTurn.guessed,
      points: currentTurn.points,
    });

    if (state.turnIndex + 1 < state.turns.length) {
      state.turnIndex += 1;
    } else {
      state.phase = 'finished';
    }
    return true;
  }

  return false;
}

export function serializeQuienSoyForPlayer(state, viewerId) {
  if (!state) return null;

  const visibleTurns = state.turns.map((turn, idx) => {
    const isSelf = turn.playerId === viewerId;
    const hideSecret = isSelf && !turn.revealed && state.phase !== 'finished';

    return {
      key: turn.key,
      index: idx,
      playerId: turn.playerId,
      playerName: turn.playerName,
      categoryLabel: turn.categoryLabel,
      hintsUsed: turn.hintsUsed,
      maxHints: turn.card.hints?.length || 0,
      unlockedHints: (turn.card.hints || []).slice(0, turn.hintsUsed),
      attemptsLeft: turn.attemptsLeft,
      feedback: turn.feedback,
      revealed: turn.revealed,
      guessed: turn.guessed,
      points: turn.points,
      cardName: hideSecret ? null : turn.card.name,
      isSecretHidden: hideSecret,
    };
  });

  return {
    gameId: state.gameId,
    phase: state.phase,
    players: state.players,
    turns: visibleTurns,
    turnIndex: state.turnIndex,
    history: state.history,
  };
}
