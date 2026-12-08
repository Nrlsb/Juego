import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import {
  BOARD_SPACES,
  GO_SALARY,
  JAIL_BAIL,
  JAIL_INDEX,
  PLAYER_TOKENS,
} from './data/board';
import { DESTINO_CARDS, SUERTE_CARDS } from './data/cards';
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
} from './engine/rules';
import {
  chooseBotHouseToBuild,
  chooseBotLiquidationStep,
  decideBotBuy,
  decideBotJailAction,
} from './engine/botAI';
import { SetupScreen } from './components/SetupScreen';
import { BoardGrid } from './components/BoardGrid';
import { PlayerSidebar } from './components/PlayerSidebar';
import { PropertyModal } from './components/PropertyModal';
import { GameOverScreen } from './components/GameOverScreen';
import { CityCrest } from './components/MonopolyArt';
import { playBasta, playReveal, playTick } from '../../lib/sound';
import './MonopolyGame.css';

const INITIAL_PLAYERS = [
  { id: 'mp_1', name: 'Jugador 1', type: 'human' },
  { id: 'mp_2', name: 'Bot Sofía', type: 'bot' },
];

const INITIAL_CONFIG = {
  startingMoney: 1500,
  maxRounds: 20,
  freeParkingPool: true,
};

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

export function MonopolyGame({ onBackToHub }) {
  const [setupPlayers, setSetupPlayers] = useState(INITIAL_PLAYERS);
  const [config, setConfig] = useState(INITIAL_CONFIG);

  const [gameState, setGameState] = useState(null);
  const [selectedSpaceId, setSelectedSpaceId] = useState(null);

  const timerRef = useRef(null);

  const clearPendingTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearPendingTimer(), []);

  const startMatch = () => {
    clearPendingTimer();
    const players = setupPlayers.map((p, idx) => ({
      id: p.id,
      name: p.name.trim() || (p.type === 'bot' ? `Bot ${idx + 1}` : `Jugador ${idx + 1}`),
      type: p.type,
      token: PLAYER_TOKENS[idx % PLAYER_TOKENS.length],
      money: config.startingMoney,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
    }));

    setSelectedSpaceId(null);
    setGameState({
      phase: 'playing',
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
      isRolling: false,
      drawnCard: null,
      landedSpaceId: null,
      lastPurchasedSpaceId: null,
      lastEvent: `Arranca ${players[0].name}. ¡Tirar los dados para empezar!`,
      eventLog: [`Comenzó la partida con $${config.startingMoney} por jugador.`],
      endReason: '',
    });
  };

  const resolveLandingState = (draft, playerIdx, spaceId, diceSum, hasExtraRoll) => {
    const player = draft.players[playerIdx];
    const space = BOARD_SPACES[spaceId];
    const logs = [];
    let nextTurnPhase = hasExtraRoll ? 'awaiting_roll' : 'turn_done';

    const pushLog = (msg) => {
      logs.push(msg);
      draft.lastEvent = msg;
    };

    if (space.type === 'go') {
      pushLog(`${player.name} cayó en Salida.`);
    } else if (space.type === 'jail') {
      pushLog(`${player.name} está de visita en la Cárcel.`);
    } else if (space.type === 'free_parking') {
      if (config.freeParkingPool && draft.freeParkingPool > 0) {
        const prize = draft.freeParkingPool;
        player.money += prize;
        draft.freeParkingPool = 0;
        playReveal();
        pushLog(`${player.name} cobró el pozo de Estacionamiento Libre: +$${prize}.`);
      } else {
        pushLog(`${player.name} descansó en Estacionamiento Libre.`);
      }
    } else if (space.type === 'go_to_jail') {
      player.position = JAIL_INDEX;
      player.inJail = true;
      player.jailTurns = 0;
      draft.doublesStreak = 0;
      draft.pendingExtraRoll = false;
      nextTurnPhase = 'turn_done';
      playBasta();
      pushLog(`${player.name} fue enviado directo a la Cárcel.`);
    } else if (space.type === 'tax') {
      player.money -= space.amount;
      if (config.freeParkingPool) {
        draft.freeParkingPool += space.amount;
      }
      pushLog(`${player.name} pagó $${space.amount} en ${space.name}.`);
      if (player.money < 0) {
        nextTurnPhase = 'awaiting_debt';
      }
    } else if (space.type === 'chance') {
      const deckKey = space.deck === 'suerte' ? 'suerteDeck' : 'destinoDeck';
      const sourceCards = space.deck === 'suerte' ? SUERTE_CARDS : DESTINO_CARDS;
      if (draft[deckKey].length === 0) {
        draft[deckKey] = shuffleList(sourceCards);
      }
      const [card, ...rest] = draft[deckKey];
      draft[deckKey] = [...rest, card];
      draft.drawnCard = {
        deck: space.deck,
        title: card.title,
        description: card.description,
        playerName: player.name,
      };

      pushLog(`${player.name} sacó ${space.name}: "${card.title}" — ${card.description}`);

      if (card.effect === 'money') {
        player.money += card.amount;
        if (card.amount < 0 && card.toPool && config.freeParkingPool) {
          draft.freeParkingPool += Math.abs(card.amount);
        }
        if (player.money < 0) nextTurnPhase = 'awaiting_debt';
      } else if (card.effect === 'jail_free') {
        player.jailFreeCards += 1;
      } else if (card.effect === 'jail') {
        player.position = JAIL_INDEX;
        player.inJail = true;
        player.jailTurns = 0;
        draft.doublesStreak = 0;
        draft.pendingExtraRoll = false;
        nextTurnPhase = 'turn_done';
      } else if (card.effect === 'collect_all') {
        let collected = 0;
        draft.players.forEach((other, idx) => {
          if (idx !== playerIdx && !other.bankrupt) {
            other.money -= card.amount;
            collected += card.amount;
          }
        });
        player.money += collected;
      } else if (card.effect === 'repairs') {
        const { houses, hotels } = countPlayerBuildings(player.id, draft.propertiesState);
        const totalRepair = houses * card.perHouse + hotels * card.perHotel;
        if (totalRepair > 0) {
          player.money -= totalRepair;
          if (config.freeParkingPool) draft.freeParkingPool += totalRepair;
          pushLog(`${player.name} pagó $${totalRepair} en reparaciones.`);
          if (player.money < 0) nextTurnPhase = 'awaiting_debt';
        }
      } else if (card.effect === 'move_to') {
        const oldPos = player.position;
        if (card.collectGo && card.target <= oldPos) {
          player.money += GO_SALARY;
          pushLog(`${player.name} pasó por la Salida y cobró $${GO_SALARY}.`);
        }
        player.position = card.target;
        const subResult = resolveLandingState(
          draft,
          playerIdx,
          card.target,
          diceSum,
          hasExtraRoll
        );
        logs.push(...subResult.logs);
        nextTurnPhase = subResult.nextTurnPhase;
      } else if (card.effect === 'move_delta') {
        const len = BOARD_SPACES.length;
        const nextPos = (player.position + card.delta + len) % len;
        player.position = nextPos;
        const subResult = resolveLandingState(
          draft,
          playerIdx,
          nextPos,
          diceSum,
          hasExtraRoll
        );
        logs.push(...subResult.logs);
        nextTurnPhase = subResult.nextTurnPhase;
      } else if (card.effect === 'nearest_station') {
        const stations = [4, 11, 18, 24];
        const nextStation =
          stations.find((idx) => idx > player.position) ?? stations[0];
        if (nextStation < player.position) {
          player.money += GO_SALARY;
          pushLog(`${player.name} pasó por la Salida y cobró $${GO_SALARY}.`);
        }
        player.position = nextStation;
        const subResult = resolveLandingState(
          draft,
          playerIdx,
          nextStation,
          diceSum,
          hasExtraRoll
        );
        logs.push(...subResult.logs);
        nextTurnPhase = subResult.nextTurnPhase;
      }
    } else if (isOwnableSpace(space)) {
      const prop = draft.propertiesState[space.id];
      if (!prop || !prop.ownerId) {
        if (player.money >= space.price) {
          nextTurnPhase = 'awaiting_buy';
          pushLog(`${player.name} cayó en ${space.name} (disponible por $${space.price}).`);
        } else {
          pushLog(
            `${player.name} cayó en ${space.name}, pero no le alcanza ($${space.price}).`
          );
        }
      } else if (prop.ownerId === player.id) {
        pushLog(`${player.name} visitó su propia propiedad: ${space.name}.`);
      } else if (prop.mortgaged) {
        pushLog(`${player.name} cayó en ${space.name} (hipotecada, no paga alquiler).`);
      } else {
        const owner = draft.players.find((p) => p.id === prop.ownerId);
        const rent = calculateRent(space, draft.propertiesState, diceSum);
        player.money -= rent;
        if (owner && !owner.bankrupt) {
          owner.money += rent;
        }
        pushLog(
          `${player.name} pagó $${rent} de alquiler a ${owner?.name || 'la banca'} por ${space.name}.`
        );
        if (player.money < 0) {
          nextTurnPhase = 'awaiting_debt';
        }
      }
    }

    return { logs, nextTurnPhase };
  };

  const applyUpdate = (updater) => {
    setGameState((prev) => {
      if (!prev || prev.phase !== 'playing') return prev;
      const draft = {
        ...prev,
        players: prev.players.map((p) => ({ ...p })),
        propertiesState: { ...prev.propertiesState },
        eventLog: [...prev.eventLog],
      };
      updater(draft);
      draft.eventLog = draft.eventLog.slice(0, 20);
      return draft;
    });
  };

  const handleRollDice = () => {
    if (!gameState || gameState.phase !== 'playing') return;
    if (gameState.turnPhase !== 'awaiting_roll' || gameState.isRolling) return;

    playTick();
    setGameState((prev) => ({
      ...prev,
      isRolling: true,
      turnPhase: 'rolling',
      drawnCard: null,
      landedSpaceId: null,
    }));

    clearPendingTimer();
    timerRef.current = window.setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const sum = d1 + d2;
      const isDoubles = d1 === d2;

      let shouldStepMove = false;
      let paidBailOnThird = false;

      applyUpdate((draft) => {
        const idx = draft.currentPlayerIndex;
        const player = draft.players[idx];
        draft.dice = [d1, d2];
        draft.isRolling = false;

        if (player.inJail) {
          if (isDoubles) {
            player.inJail = false;
            player.jailTurns = 0;
            draft.pendingExtraRoll = false;
            draft.turnPhase = 'moving';
            const msg = `${player.name} sacó dobles (${d1}+${d2}) y salió de la Cárcel.`;
            draft.lastEvent = msg;
            draft.eventLog.unshift(msg);
            shouldStepMove = true;
            return;
          }

          player.jailTurns += 1;
          if (player.jailTurns >= 3) {
            player.inJail = false;
            player.jailTurns = 0;
            player.money -= JAIL_BAIL;
            if (config.freeParkingPool) draft.freeParkingPool += JAIL_BAIL;
            paidBailOnThird = true;
            draft.turnPhase = 'moving';
            const msg = `${player.name} cumplió 3 turnos, pagó $${JAIL_BAIL} y avanza ${sum}.`;
            draft.lastEvent = msg;
            draft.eventLog.unshift(msg);
            shouldStepMove = true;
          } else {
            const msg = `${player.name} sacó ${d1} y ${d2}. Sigue en la Cárcel (${player.jailTurns}/3).`;
            draft.lastEvent = msg;
            draft.eventLog.unshift(msg);
            draft.turnPhase = 'turn_done';
          }
          return;
        }

        const nextStreak = isDoubles ? draft.doublesStreak + 1 : 0;
        if (nextStreak >= 3) {
          player.position = JAIL_INDEX;
          player.inJail = true;
          player.jailTurns = 0;
          draft.doublesStreak = 0;
          draft.pendingExtraRoll = false;
          draft.landedSpaceId = JAIL_INDEX;
          const msg = `${player.name} sacó 3 dobles seguidos y fue a la Cárcel.`;
          draft.lastEvent = msg;
          draft.eventLog.unshift(msg);
          draft.turnPhase = 'turn_done';
          playBasta();
          return;
        }

        draft.doublesStreak = nextStreak;
        draft.pendingExtraRoll = isDoubles;
        draft.turnPhase = 'moving';
        draft.lastEvent = `${player.name} sacó ${d1} + ${d2} = ${sum}.`;
        shouldStepMove = true;
      });

      if (!shouldStepMove) return;

      const stepForward = (stepNum) => {
        timerRef.current = window.setTimeout(() => {
          playTick();
          applyUpdate((draft) => {
            const idx = draft.currentPlayerIndex;
            const player = draft.players[idx];
            const nextPos = (player.position + 1) % BOARD_SPACES.length;
            player.position = nextPos;

            if (nextPos === 0) {
              player.money += GO_SALARY;
              playReveal();
              const goMsg = `${player.name} pasó por Salida y cobró $${GO_SALARY}.`;
              draft.eventLog.unshift(goMsg);
            }

            if (stepNum === sum) {
              const hasExtra = !paidBailOnThird && draft.pendingExtraRoll;
              const res = resolveLandingState(draft, idx, nextPos, sum, hasExtra);
              res.logs.reverse().forEach((l) => draft.eventLog.unshift(l));
              draft.landedSpaceId = player.position;
              draft.turnPhase =
                player.money < 0 ? 'awaiting_debt' : res.nextTurnPhase;

              if (draft.turnPhase === 'awaiting_roll' && isDoubles) {
                draft.lastEvent = `${draft.lastEvent} ¡Dobles (${d1}+${d2}), tira otra vez!`;
              }
            }
          });

          if (stepNum < sum) {
            stepForward(stepNum + 1);
          }
        }, 115);
      };

      stepForward(1);
    }, 540);
  };

  const handlePayBail = () => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      if (!player.inJail || player.money < JAIL_BAIL) return;
      player.money -= JAIL_BAIL;
      player.inJail = false;
      player.jailTurns = 0;
      if (config.freeParkingPool) draft.freeParkingPool += JAIL_BAIL;
      const msg = `${player.name} pagó $${JAIL_BAIL} de fianza y quedó libre.`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const handleUseJailCard = () => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      if (!player.inJail || (player.jailFreeCards || 0) <= 0) return;
      player.jailFreeCards -= 1;
      player.inJail = false;
      player.jailTurns = 0;
      const msg = `${player.name} usó su pase libre y salió de la Cárcel.`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const handleBuyProperty = () => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[player.position];
      if (!isOwnableSpace(space) || player.money < space.price) return;
      if (draft.propertiesState[space.id]?.ownerId) return;

      player.money -= space.price;
      draft.propertiesState[space.id] = {
        ownerId: player.id,
        houses: 0,
        mortgaged: false,
      };
      draft.lastPurchasedSpaceId = space.id;
      playReveal();
      const msg = `${player.name} compró ${space.name} por $${space.price}.`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
      draft.turnPhase = draft.pendingExtraRoll ? 'awaiting_roll' : 'turn_done';
    });
  };

  const handleSkipBuy = () => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[player.position];
      const msg = `${player.name} decidió no comprar ${space.name}.`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
      draft.turnPhase = draft.pendingExtraRoll ? 'awaiting_roll' : 'turn_done';
    });
  };

  const handleBuildHouse = (spaceId) => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[spaceId];
      if (!canBuildHouse(player, spaceId, draft.propertiesState)) return;
      const cost = getHouseCost(space);
      const currentProp = draft.propertiesState[spaceId];
      const nextHouses = (currentProp.houses || 0) + 1;
      player.money -= cost;
      draft.propertiesState[spaceId] = {
        ...currentProp,
        houses: nextHouses,
      };
      draft.lastPurchasedSpaceId = spaceId;
      playReveal();
      const label = nextHouses === 5 ? 'un Hotel' : `casa #${nextHouses}`;
      const msg = `${player.name} construyó ${label} en ${space.name} (-$${cost}).`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const handleSellHouse = (spaceId) => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[spaceId];
      if (!canSellHouse(player, spaceId, draft.propertiesState)) return;
      const refund = Math.floor(getHouseCost(space) / 2);
      const currentProp = draft.propertiesState[spaceId];
      player.money += refund;
      draft.propertiesState[spaceId] = {
        ...currentProp,
        houses: currentProp.houses - 1,
      };
      const msg = `${player.name} vendió una casa de ${space.name} (+$${refund}).`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const handleMortgage = (spaceId) => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[spaceId];
      if (!canMortgage(player, spaceId, draft.propertiesState)) return;
      const val = getMortgageValue(space);
      player.money += val;
      draft.propertiesState[spaceId] = {
        ...draft.propertiesState[spaceId],
        mortgaged: true,
      };
      const msg = `${player.name} hipotecó ${space.name} y recibió $${val}.`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const handleUnmortgage = (spaceId) => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      const space = BOARD_SPACES[spaceId];
      if (!canUnmortgage(player, spaceId, draft.propertiesState)) return;
      const cost = getUnmortgageCost(space);
      player.money -= cost;
      draft.propertiesState[spaceId] = {
        ...draft.propertiesState[spaceId],
        mortgaged: false,
      };
      const msg = `${player.name} levantó la hipoteca de ${space.name} (-$${cost}).`;
      draft.lastEvent = msg;
      draft.eventLog.unshift(msg);
    });
  };

  const advanceToNextTurn = (draft) => {
    const alive = draft.players.filter((p) => !p.bankrupt);
    if (alive.length <= 1) {
      draft.phase = 'finished';
      draft.endReason = `${alive[0]?.name || 'Un jugador'} ganó por bancarrota rival`;
      return;
    }

    const prevIdx = draft.currentPlayerIndex;
    const nextIdx = findNextActivePlayerIndex(draft.players, prevIdx);
    const wrappedRound = nextIdx <= prevIdx ? draft.roundCounter + 1 : draft.roundCounter;

    if (config.maxRounds > 0 && wrappedRound > config.maxRounds) {
      draft.phase = 'finished';
      draft.endReason = `Partida completada (${config.maxRounds} vueltas)`;
      return;
    }

    draft.currentPlayerIndex = nextIdx;
    draft.roundCounter = wrappedRound;
    draft.turnPhase = 'awaiting_roll';
    draft.doublesStreak = 0;
    draft.pendingExtraRoll = false;
    draft.drawnCard = null;
    draft.landedSpaceId = null;
    draft.lastEvent = `Turno de ${draft.players[nextIdx].name}.`;
  };

  const handleEndTurn = () => {
    applyUpdate((draft) => {
      advanceToNextTurn(draft);
    });
  };

  const handleDeclareBankruptcy = () => {
    applyUpdate((draft) => {
      const player = draft.players[draft.currentPlayerIndex];
      player.bankrupt = true;
      Object.keys(draft.propertiesState).forEach((idKey) => {
        if (draft.propertiesState[idKey]?.ownerId === player.id) {
          delete draft.propertiesState[idKey];
        }
      });
      playBasta();
      const msg = `${player.name} cayó en bancarrota y sus propiedades volvieron al banco.`;
      draft.eventLog.unshift(msg);
      advanceToNextTurn(draft);
    });
  };

  // Automatización de turnos para Bots
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase !== 'playing' ||
      gameState.isRolling ||
      gameState.turnPhase === 'moving'
    ) {
      return;
    }
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (!currentPlayer || currentPlayer.type !== 'bot' || currentPlayer.bankrupt) {
      return;
    }

    clearPendingTimer();

    if (gameState.turnPhase === 'awaiting_roll') {
      timerRef.current = window.setTimeout(() => {
        if (currentPlayer.inJail) {
          const decision = decideBotJailAction(
            currentPlayer,
            gameState.propertiesState
          );
          if (decision === 'use_card') {
            handleUseJailCard();
            return;
          }
          if (decision === 'pay_bail') {
            handlePayBail();
            return;
          }
        }
        handleRollDice();
      }, 650);
    } else if (gameState.turnPhase === 'awaiting_buy') {
      timerRef.current = window.setTimeout(() => {
        const space = BOARD_SPACES[currentPlayer.position];
        if (decideBotBuy(currentPlayer, space, gameState.propertiesState)) {
          handleBuyProperty();
        } else {
          handleSkipBuy();
        }
      }, 650);
    } else if (gameState.turnPhase === 'awaiting_debt') {
      timerRef.current = window.setTimeout(() => {
        if (currentPlayer.money >= 0) {
          handleEndTurn();
          return;
        }
        const step = chooseBotLiquidationStep(
          currentPlayer,
          gameState.propertiesState
        );
        if (!step) {
          handleDeclareBankruptcy();
        } else if (step.action === 'sell_house') {
          handleSellHouse(step.space.id);
        } else {
          handleMortgage(step.space.id);
        }
      }, 550);
    } else if (gameState.turnPhase === 'turn_done') {
      timerRef.current = window.setTimeout(() => {
        const buildTarget = chooseBotHouseToBuild(
          currentPlayer,
          gameState.propertiesState
        );
        if (buildTarget) {
          handleBuildHouse(buildTarget.id);
        }
        handleEndTurn();
      }, 650);
    }

    return () => clearPendingTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState]);

  if (!gameState) {
    return (
      <div className="mp-game">
        <div className="mp-game-intro">
          <div className="mp-game-intro__brand">
            <CityCrest size={50} />
            <div>
              <h1 className="mp-game-intro__title">Monopoly — La Gran Ciudad</h1>
              <p className="mp-game-intro__sub">
                Comprá calles y estaciones, cobrá alquileres, construí casas y hoteles y
                llevá tu patrimonio al primer puesto.
              </p>
            </div>
          </div>
          <Badge variant="gold">2 a 4 jugadores · Tablero + Bots</Badge>
        </div>

        <SetupScreen
          players={setupPlayers}
          onPlayersChange={setSetupPlayers}
          config={config}
          onConfigChange={setConfig}
          onStartGame={startMatch}
        />
      </div>
    );
  }

  if (gameState.phase === 'finished') {
    return (
      <div className="mp-game">
        <GameOverScreen
          players={gameState.players}
          propertiesState={gameState.propertiesState}
          endReason={gameState.endReason}
          onRematch={startMatch}
          onBackToSetup={() => {
            clearPendingTimer();
            setGameState(null);
          }}
          onBackToHub={onBackToHub}
        />
      </div>
    );
  }

  const currentPlayer = gameState.players[gameState.currentPlayerIndex];
  const inspectedSpace =
    selectedSpaceId !== null ? BOARD_SPACES[selectedSpaceId] : null;
  const canManageNow =
    gameState.turnPhase === 'awaiting_roll' ||
    gameState.turnPhase === 'turn_done' ||
    gameState.turnPhase === 'awaiting_debt';

  return (
    <div className="mp-game">
      <div className="mp-play-layout">
        <BoardGrid
          players={gameState.players}
          propertiesState={gameState.propertiesState}
          currentPlayer={currentPlayer}
          turnPhase={gameState.turnPhase}
          dice={gameState.dice}
          isRolling={gameState.isRolling}
          freeParkingPool={gameState.freeParkingPool}
          freeParkingEnabled={config.freeParkingPool}
          lastEvent={gameState.lastEvent}
          drawnCard={gameState.drawnCard}
          landedSpaceId={gameState.landedSpaceId}
          isStepAnimating={gameState.turnPhase === 'moving'}
          roundCounter={gameState.roundCounter}
          maxRounds={config.maxRounds}
          onDismissCard={() =>
            setGameState((prev) =>
              prev ? { ...prev, drawnCard: null } : prev
            )
          }
          onSelectSpace={setSelectedSpaceId}
          onRollDice={handleRollDice}
          onPayBail={handlePayBail}
          onUseJailCard={handleUseJailCard}
          onBuyProperty={handleBuyProperty}
          onSkipBuy={handleSkipBuy}
          onEndTurn={handleEndTurn}
          onDeclareBankruptcy={handleDeclareBankruptcy}
        />

        <PlayerSidebar
          players={gameState.players}
          currentPlayerIndex={gameState.currentPlayerIndex}
          propertiesState={gameState.propertiesState}
          eventLog={gameState.eventLog}
          onSelectSpace={setSelectedSpaceId}
        />
      </div>

      <PropertyModal
        space={inspectedSpace}
        propertiesState={gameState.propertiesState}
        players={gameState.players}
        currentPlayer={currentPlayer}
        canManageNow={canManageNow}
        onClose={() => setSelectedSpaceId(null)}
        onBuildHouse={handleBuildHouse}
        onSellHouse={handleSellHouse}
        onMortgage={handleMortgage}
        onUnmortgage={handleUnmortgage}
      />
    </div>
  );
}
