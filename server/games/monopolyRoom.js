import {
  BOARD_SPACES,
  GO_SALARY,
  JAIL_BAIL,
  JAIL_INDEX,
  PLAYER_TOKENS,
} from '../../src/games/monopoly/data/board.js';
import {
  DESTINO_CARDS,
  SUERTE_CARDS,
} from '../../src/games/monopoly/data/cards.js';
import {
  calculateRent,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  countPlayerBuildings,
  getHouseCost,
  getMortgageValue,
  getUnmortgageCost,
  isOwnableSpace,
} from '../../src/games/monopoly/engine/rules.js';

function shuffleList(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function findNextActivePlayerIndex(players, fromIndex) {
  const total = players.length;
  for (let offset = 1; offset <= total; offset += 1) {
    const idx = (fromIndex + offset) % total;
    if (!players[idx].bankrupt) return idx;
  }
  return fromIndex;
}

function resolveLandingState(state, playerIdx, spaceId, diceSum, hasExtraRoll) {
  const player = state.players[playerIdx];
  const space = BOARD_SPACES[spaceId];
  const logs = [];
  let nextTurnPhase = hasExtraRoll ? 'awaiting_roll' : 'turn_done';

  const pushLog = (msg) => {
    logs.push(msg);
    state.lastEvent = msg;
  };

  if (space.type === 'go') {
    pushLog(`${player.name} cayó en Salida.`);
  } else if (space.type === 'jail') {
    pushLog(`${player.name} está de visita en la Cárcel.`);
  } else if (space.type === 'free_parking') {
    if (state.freeParkingEnabled && state.freeParkingPool > 0) {
      const prize = state.freeParkingPool;
      player.money += prize;
      state.freeParkingPool = 0;
      pushLog(`${player.name} cobró el pozo de Estacionamiento Libre: +$${prize}.`);
    } else {
      pushLog(`${player.name} descansó en Estacionamiento Libre.`);
    }
  } else if (space.type === 'go_to_jail') {
    player.position = JAIL_INDEX;
    player.inJail = true;
    player.jailTurns = 0;
    state.doublesStreak = 0;
    state.pendingExtraRoll = false;
    nextTurnPhase = 'turn_done';
    pushLog(`${player.name} fue enviado directo a la Cárcel.`);
  } else if (space.type === 'tax') {
    player.money -= space.amount;
    if (state.freeParkingEnabled) state.freeParkingPool += space.amount;
    pushLog(`${player.name} pagó $${space.amount} en ${space.name}.`);
    if (player.money < 0) nextTurnPhase = 'awaiting_debt';
  } else if (space.type === 'chance') {
    const deckKey = space.deck === 'suerte' ? 'suerteDeck' : 'destinoDeck';
    const sourceCards = space.deck === 'suerte' ? SUERTE_CARDS : DESTINO_CARDS;
    if (state[deckKey].length === 0) state[deckKey] = shuffleList(sourceCards);
    const [card, ...rest] = state[deckKey];
    state[deckKey] = [...rest, card];

    pushLog(`${player.name} sacó ${space.name}: "${card.title}" — ${card.description}`);

    if (card.effect === 'money') {
      player.money += card.amount;
      if (card.amount < 0 && card.toPool && state.freeParkingEnabled) {
        state.freeParkingPool += Math.abs(card.amount);
      }
      if (player.money < 0) nextTurnPhase = 'awaiting_debt';
    } else if (card.effect === 'jail_free') {
      player.jailFreeCards += 1;
    } else if (card.effect === 'jail') {
      player.position = JAIL_INDEX;
      player.inJail = true;
      player.jailTurns = 0;
      state.doublesStreak = 0;
      state.pendingExtraRoll = false;
      nextTurnPhase = 'turn_done';
    } else if (card.effect === 'collect_all') {
      let collected = 0;
      state.players.forEach((other, idx) => {
        if (idx !== playerIdx && !other.bankrupt) {
          other.money -= card.amount;
          collected += card.amount;
        }
      });
      player.money += collected;
    } else if (card.effect === 'repairs') {
      const { houses, hotels } = countPlayerBuildings(player.id, state.propertiesState);
      const totalRepair = houses * card.perHouse + hotels * card.perHotel;
      if (totalRepair > 0) {
        player.money -= totalRepair;
        if (state.freeParkingEnabled) state.freeParkingPool += totalRepair;
        pushLog(`${player.name} pagó $${totalRepair} en reparaciones.`);
        if (player.money < 0) nextTurnPhase = 'awaiting_debt';
      }
    } else if (card.effect === 'move_to') {
      const oldPos = player.position;
      if (card.collectGo && card.target <= oldPos) {
        player.money += GO_SALARY;
        pushLog(`${player.name} pasó por Salida y cobró $${GO_SALARY}.`);
      }
      player.position = card.target;
      const sub = resolveLandingState(state, playerIdx, card.target, diceSum, hasExtraRoll);
      logs.push(...sub.logs);
      nextTurnPhase = sub.nextTurnPhase;
    } else if (card.effect === 'move_delta') {
      const len = BOARD_SPACES.length;
      const nextPos = (player.position + card.delta + len) % len;
      player.position = nextPos;
      const sub = resolveLandingState(state, playerIdx, nextPos, diceSum, hasExtraRoll);
      logs.push(...sub.logs);
      nextTurnPhase = sub.nextTurnPhase;
    } else if (card.effect === 'nearest_station') {
      const stations = [4, 11, 18, 24];
      const nextStation = stations.find((idx) => idx > player.position) ?? stations[0];
      if (nextStation < player.position) {
        player.money += GO_SALARY;
        pushLog(`${player.name} pasó por Salida y cobró $${GO_SALARY}.`);
      }
      player.position = nextStation;
      const sub = resolveLandingState(state, playerIdx, nextStation, diceSum, hasExtraRoll);
      logs.push(...sub.logs);
      nextTurnPhase = sub.nextTurnPhase;
    }
  } else if (isOwnableSpace(space)) {
    const prop = state.propertiesState[space.id];
    if (!prop || !prop.ownerId) {
      if (player.money >= space.price) {
        nextTurnPhase = 'awaiting_buy';
        pushLog(`${player.name} cayó en ${space.name} (disponible por $${space.price}).`);
      } else {
        pushLog(`${player.name} cayó en ${space.name}, pero no le alcanza ($${space.price}).`);
      }
    } else if (prop.ownerId === player.id) {
      pushLog(`${player.name} visitó su propiedad: ${space.name}.`);
    } else if (prop.mortgaged) {
      pushLog(`${player.name} cayó en ${space.name} (hipotecada, sin alquiler).`);
    } else {
      const owner = state.players.find((p) => p.id === prop.ownerId);
      const rent = calculateRent(space, state.propertiesState, diceSum);
      player.money -= rent;
      if (owner && !owner.bankrupt) owner.money += rent;
      pushLog(`${player.name} pagó $${rent} de alquiler a ${owner?.name || 'la banca'} por ${space.name}.`);
      if (player.money < 0) nextTurnPhase = 'awaiting_debt';
    }
  }

  return { logs, nextTurnPhase };
}

function advanceToNextTurn(state) {
  const alive = state.players.filter((p) => !p.bankrupt);
  if (alive.length <= 1) {
    state.phase = 'finished';
    state.endReason = `${alive[0]?.name || 'Un jugador'} ganó por bancarrota rival`;
    return;
  }

  const prevIdx = state.currentPlayerIndex;
  const nextIdx = findNextActivePlayerIndex(state.players, prevIdx);
  const wrappedRound = nextIdx <= prevIdx ? state.roundCounter + 1 : state.roundCounter;

  if (state.maxRounds > 0 && wrappedRound > state.maxRounds) {
    state.phase = 'finished';
    state.endReason = `Partida completada (${state.maxRounds} vueltas)`;
    return;
  }

  state.currentPlayerIndex = nextIdx;
  state.roundCounter = wrappedRound;
  state.turnPhase = 'awaiting_roll';
  state.doublesStreak = 0;
  state.pendingExtraRoll = false;
  state.lastEvent = `Turno de ${state.players[nextIdx].name}.`;
}

export function createInitialMonopolyState(room, config = {}) {
  const startingMoney = Number(config.startingMoney) || 1500;
  const maxRounds = config.maxRounds === undefined ? 20 : Number(config.maxRounds);
  const freeParkingEnabled = config.freeParkingPool !== false;

  const players = room.players.slice(0, 4).map((p, idx) => ({
    id: p.id,
    name: p.name,
    type: 'human',
    token: PLAYER_TOKENS[idx % PLAYER_TOKENS.length],
    money: startingMoney,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    bankrupt: false,
  }));

  room.gameState = {
    gameId: 'monopoly',
    phase: 'playing',
    startingMoney,
    maxRounds,
    freeParkingEnabled,
    players,
    propertiesState: {},
    suerteDeck: shuffleList(SUERTE_CARDS),
    destinoDeck: shuffleList(DESTINO_CARDS),
    currentPlayerIndex: 0,
    turnPhase: 'awaiting_roll',
    doublesStreak: 0,
    pendingExtraRoll: false,
    roundCounter: 1,
    freeParkingPool: 0,
    dice: [1, 1],
    lastEvent: `Arranca ${players[0].name}. ¡Tirar los dados!`,
    eventLog: [`Comenzó la partida online con $${startingMoney} por jugador.`],
    endReason: '',
  };
}

export function handleMonopolyAction(room, playerId, action, payload = {}) {
  const state = room.gameState;
  if (!state) return false;

  if (action === 'rematch' && state.phase === 'finished') {
    if (room.hostId !== playerId) return false;
    createInitialMonopolyState(room, {
      startingMoney: state.startingMoney,
      maxRounds: state.maxRounds,
      freeParkingPool: state.freeParkingEnabled,
    });
    return true;
  }

  if (state.phase !== 'playing') return false;
  const idx = state.currentPlayerIndex;
  const player = state.players[idx];
  if (!player || player.id !== playerId || player.bankrupt) return false;

  if (action === 'roll' && state.turnPhase === 'awaiting_roll') {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const sum = d1 + d2;
    const isDoubles = d1 === d2;
    state.dice = [d1, d2];

    if (player.inJail) {
      if (isDoubles) {
        player.inJail = false;
        player.jailTurns = 0;
        state.pendingExtraRoll = false;
        const newPos = (player.position + sum) % BOARD_SPACES.length;
        player.position = newPos;
        state.eventLog.unshift(`${player.name} sacó dobles (${d1}+${d2}) y salió de la Cárcel.`);
        const res = resolveLandingState(state, idx, newPos, sum, false);
        res.logs.reverse().forEach((l) => state.eventLog.unshift(l));
        state.turnPhase = res.nextTurnPhase;
      } else {
        player.jailTurns += 1;
        if (player.jailTurns >= 3) {
          player.inJail = false;
          player.jailTurns = 0;
          player.money -= JAIL_BAIL;
          if (state.freeParkingEnabled) state.freeParkingPool += JAIL_BAIL;
          const newPos = (player.position + sum) % BOARD_SPACES.length;
          player.position = newPos;
          state.eventLog.unshift(`${player.name} cumplió 3 turnos, pagó $${JAIL_BAIL} y avanzó ${sum}.`);
          const res = resolveLandingState(state, idx, newPos, sum, false);
          res.logs.reverse().forEach((l) => state.eventLog.unshift(l));
          state.turnPhase = player.money < 0 ? 'awaiting_debt' : res.nextTurnPhase;
        } else {
          const msg = `${player.name} sacó ${d1} y ${d2}. Sigue en la Cárcel (${player.jailTurns}/3).`;
          state.lastEvent = msg;
          state.eventLog.unshift(msg);
          state.turnPhase = 'turn_done';
        }
      }
      state.eventLog = state.eventLog.slice(0, 20);
      return true;
    }

    const nextStreak = isDoubles ? state.doublesStreak + 1 : 0;
    if (nextStreak >= 3) {
      player.position = JAIL_INDEX;
      player.inJail = true;
      player.jailTurns = 0;
      state.doublesStreak = 0;
      state.pendingExtraRoll = false;
      const msg = `${player.name} sacó 3 dobles seguidos y fue a la Cárcel.`;
      state.lastEvent = msg;
      state.eventLog.unshift(msg);
      state.turnPhase = 'turn_done';
      state.eventLog = state.eventLog.slice(0, 20);
      return true;
    }

    state.doublesStreak = nextStreak;
    state.pendingExtraRoll = isDoubles;
    const rawNext = player.position + sum;
    const newPos = rawNext % BOARD_SPACES.length;

    if (rawNext >= BOARD_SPACES.length) {
      player.money += GO_SALARY;
      state.eventLog.unshift(`${player.name} pasó por Salida y cobró $${GO_SALARY}.`);
    }

    player.position = newPos;
    const res = resolveLandingState(state, idx, newPos, sum, isDoubles);
    res.logs.reverse().forEach((l) => state.eventLog.unshift(l));
    state.turnPhase = res.nextTurnPhase;
    if (res.nextTurnPhase === 'awaiting_roll' && isDoubles) {
      state.lastEvent = `${state.lastEvent} ¡Dobles (${d1}+${d2}), vuelve a tirar!`;
    }
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'pay_bail' && state.turnPhase === 'awaiting_roll') {
    if (!player.inJail || player.money < JAIL_BAIL) return false;
    player.money -= JAIL_BAIL;
    player.inJail = false;
    player.jailTurns = 0;
    if (state.freeParkingEnabled) state.freeParkingPool += JAIL_BAIL;
    const msg = `${player.name} pagó $${JAIL_BAIL} de fianza y quedó libre.`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'use_jail_card' && state.turnPhase === 'awaiting_roll') {
    if (!player.inJail || (player.jailFreeCards || 0) <= 0) return false;
    player.jailFreeCards -= 1;
    player.inJail = false;
    player.jailTurns = 0;
    const msg = `${player.name} usó su pase libre y salió de la Cárcel.`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'buy' && state.turnPhase === 'awaiting_buy') {
    const space = BOARD_SPACES[player.position];
    if (!isOwnableSpace(space) || player.money < space.price) return false;
    if (state.propertiesState[space.id]?.ownerId) return false;
    player.money -= space.price;
    state.propertiesState[space.id] = { ownerId: player.id, houses: 0, mortgaged: false };
    const msg = `${player.name} compró ${space.name} por $${space.price}.`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.turnPhase = state.pendingExtraRoll ? 'awaiting_roll' : 'turn_done';
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'skip_buy' && state.turnPhase === 'awaiting_buy') {
    const space = BOARD_SPACES[player.position];
    const msg = `${player.name} decidió no comprar ${space.name}.`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.turnPhase = state.pendingExtraRoll ? 'awaiting_roll' : 'turn_done';
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  const canManage =
    state.turnPhase === 'awaiting_roll' ||
    state.turnPhase === 'turn_done' ||
    state.turnPhase === 'awaiting_debt';

  if (action === 'build_house' && canManage) {
    const { spaceId } = payload;
    const space = BOARD_SPACES[spaceId];
    if (!canBuildHouse(player, spaceId, state.propertiesState)) return false;
    const cost = getHouseCost(space);
    const prop = state.propertiesState[spaceId];
    const nextHouses = (prop.houses || 0) + 1;
    player.money -= cost;
    state.propertiesState[spaceId] = { ...prop, houses: nextHouses };
    const label = nextHouses === 5 ? 'un Hotel' : `casa #${nextHouses}`;
    const msg = `${player.name} construyó ${label} en ${space.name} (-$${cost}).`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'sell_house' && canManage) {
    const { spaceId } = payload;
    const space = BOARD_SPACES[spaceId];
    if (!canSellHouse(player, spaceId, state.propertiesState)) return false;
    const refund = Math.floor(getHouseCost(space) / 2);
    const prop = state.propertiesState[spaceId];
    player.money += refund;
    state.propertiesState[spaceId] = { ...prop, houses: prop.houses - 1 };
    const msg = `${player.name} vendió una casa de ${space.name} (+$${refund}).`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'mortgage' && canManage) {
    const { spaceId } = payload;
    const space = BOARD_SPACES[spaceId];
    if (!canMortgage(player, spaceId, state.propertiesState)) return false;
    const val = getMortgageValue(space);
    player.money += val;
    state.propertiesState[spaceId] = { ...state.propertiesState[spaceId], mortgaged: true };
    const msg = `${player.name} hipotecó ${space.name} y recibió $${val}.`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'unmortgage' && canManage) {
    const { spaceId } = payload;
    const space = BOARD_SPACES[spaceId];
    if (!canUnmortgage(player, spaceId, state.propertiesState)) return false;
    const cost = getUnmortgageCost(space);
    player.money -= cost;
    state.propertiesState[spaceId] = { ...state.propertiesState[spaceId], mortgaged: false };
    const msg = `${player.name} levantó la hipoteca de ${space.name} (-$${cost}).`;
    state.lastEvent = msg;
    state.eventLog.unshift(msg);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'end_turn' && (state.turnPhase === 'turn_done' || (state.turnPhase === 'awaiting_debt' && player.money >= 0))) {
    advanceToNextTurn(state);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  if (action === 'bankrupt' && state.turnPhase === 'awaiting_debt') {
    player.bankrupt = true;
    Object.keys(state.propertiesState).forEach((k) => {
      if (state.propertiesState[k]?.ownerId === player.id) {
        delete state.propertiesState[k];
      }
    });
    const msg = `${player.name} cayó en bancarrota y sus propiedades volvieron al banco.`;
    state.eventLog.unshift(msg);
    advanceToNextTurn(state);
    state.eventLog = state.eventLog.slice(0, 20);
    return true;
  }

  return false;
}

export function serializeMonopolyForPlayer(state) {
  if (!state) return null;
  const { suerteDeck, destinoDeck, ...publicState } = state;
  return publicState;
}
