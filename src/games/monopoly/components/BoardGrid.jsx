import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Coins,
  Dices,
  KeyRound,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { BOARD_SPACES, COLOR_GROUPS, JAIL_BAIL } from '../data/board';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { DiceView } from './DiceView';
import {
  BuildingIcons,
  CityCenterBackdrop,
  SpaceArtwork,
  TokenArtwork,
} from './MonopolyArt';
import { playTick } from '../../../lib/sound';

export function BoardGrid({
  players,
  propertiesState,
  currentPlayer,
  turnPhase,
  dice,
  isRolling,
  freeParkingPool,
  freeParkingEnabled,
  lastEvent,
  drawnCard = null,
  landedSpaceId = null,
  isStepAnimating = false,
  roundCounter,
  maxRounds,
  onDismissCard,
  onSelectSpace,
  onRollDice,
  onPayBail,
  onUseJailCard,
  onBuyProperty,
  onSkipBuy,
  onEndTurn,
  onDeclareBankruptcy,
}) {
  // Interpolación visual paso a paso cuando el estado viene de un salto remoto (Online)
  const [visualPositions, setVisualPositions] = useState(() =>
    Object.fromEntries(players.map((p) => [p.id, p.position]))
  );
  const targetPosRef = useRef(
    Object.fromEntries(players.map((p) => [p.id, p.position]))
  );
  const stepTimerRef = useRef(null);

  useEffect(() => {
    if (isStepAnimating) {
      const synced = Object.fromEntries(players.map((p) => [p.id, p.position]));
      targetPosRef.current = synced;
      setVisualPositions(synced);
      return undefined;
    }

    const moves = [];
    players.forEach((p) => {
      const prevPos = targetPosRef.current[p.id];
      if (prevPos !== undefined && prevPos !== p.position) {
        const forwardDist =
          (p.position - prevPos + BOARD_SPACES.length) % BOARD_SPACES.length;
        if (forwardDist >= 1 && forwardDist <= 12) {
          moves.push({ id: p.id, from: prevPos, dist: forwardDist, to: p.position });
        }
      }
      targetPosRef.current[p.id] = p.position;
    });

    if (moves.length === 0) {
      setVisualPositions(
        Object.fromEntries(players.map((p) => [p.id, p.position]))
      );
      return undefined;
    }

    const activeMove = moves[0];
    let step = 1;

    const tickStep = () => {
      playTick();
      const nextPos = (activeMove.from + step) % BOARD_SPACES.length;
      setVisualPositions((prev) => ({
        ...prev,
        [activeMove.id]: nextPos,
      }));
      if (step < activeMove.dist) {
        step += 1;
        stepTimerRef.current = window.setTimeout(tickStep, 90);
      }
    };

    stepTimerRef.current = window.setTimeout(tickStep, 90);
    return () => {
      if (stepTimerRef.current) {
        window.clearTimeout(stepTimerRef.current);
        stepTimerRef.current = null;
      }
    };
  }, [players, isStepAnimating]);

  const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
  const currentSpace = currentPlayer ? BOARD_SPACES[currentPlayer.position] : null;
  const isHumanTurn = currentPlayer && currentPlayer.type === 'human';

  const canBuyCurrent =
    isHumanTurn &&
    turnPhase === 'awaiting_buy' &&
    currentSpace &&
    currentPlayer.money >= (currentSpace.price || 0);

  return (
    <div className="mp-board" role="region" aria-label="Tablero de Monopoly La Gran Ciudad">
      {BOARD_SPACES.map((space) => {
        const prop = propertiesState[space.id];
        const owner = prop?.ownerId ? playersById[prop.ownerId] : null;
        const groupColor =
          space.type === 'street' ? COLOR_GROUPS[space.group]?.hex : null;
        const playersHere = players.filter((p) => {
          if (p.bankrupt) return false;
          const pos = visualPositions[p.id] ?? p.position;
          return pos === space.id;
        });
        const houses = prop?.houses || 0;
        const currentVisualPos = currentPlayer
          ? visualPositions[currentPlayer.id] ?? currentPlayer.position
          : -1;
        const isCurrentSpot = currentPlayer && currentVisualPos === space.id;
        const isLanded = landedSpaceId === space.id;

        return (
          <button
            key={space.id}
            type="button"
            onClick={() => onSelectSpace(space.id)}
            style={{
              gridRow: space.row,
              gridColumn: space.col,
            }}
            className={[
              'mp-space',
              `mp-space--${space.side}`,
              space.type === 'chance' ? `mp-space--${space.deck}` : '',
              space.type === 'tax' ? 'mp-space--tax' : '',
              prop?.mortgaged ? 'is-mortgaged' : '',
              isCurrentSpot ? 'is-current-spot' : '',
              isLanded ? 'is-landed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={`${space.name}${space.price ? `, precio $${space.price}` : ''}${
              owner ? `, dueño ${owner.name}` : ''
            }`}
          >
            {groupColor && (
              <span
                className="mp-space__color-bar"
                style={{ backgroundColor: groupColor }}
                aria-hidden="true"
              />
            )}

            <div className="mp-space__body">
              <div className="mp-space__title-row">
                <span className="mp-space__name">{space.shortName}</span>
              </div>

              {space.type !== 'street' && (
                <div className="mp-space__art" aria-hidden="true">
                  <SpaceArtwork
                    space={space}
                    size={space.side === 'corner' ? 24 : 19}
                  />
                </div>
              )}

              {space.price && (
                <span className="mp-space__price mono-num">${space.price}</span>
              )}

              {owner && (
                <div className="mp-space__owner-row">
                  <span
                    className="mp-space__owner-dot"
                    style={{ backgroundColor: owner.token.color }}
                    title={`Dueño: ${owner.name}`}
                  />
                  <BuildingIcons houses={houses} />
                  {prop?.mortgaged && <span className="mp-space__hip">HIP</span>}
                </div>
              )}

              {playersHere.length > 0 && (
                <div className="mp-space__tokens" aria-hidden="true">
                  {playersHere.map((p) => (
                    <span
                      key={`${p.id}-${space.id}`}
                      className={`mp-token-chip ${
                        p.id === currentPlayer?.id ? 'is-active-token' : ''
                      }`}
                      style={{ backgroundColor: p.token.color }}
                      title={`${p.name} (${p.token.pieceName || p.token.label})`}
                    >
                      <TokenArtwork tokenId={p.token.id} size={13} />
                    </span>
                  ))}
                </div>
              )}
            </div>
          </button>
        );
      })}

      {/* Centro del tablero (6x6) */}
      <div className="mp-board-center">
        <CityCenterBackdrop />

        {drawnCard && (
          <div
            className={`mp-chance-toast mp-chance-toast--${drawnCard.deck}`}
            role="status"
          >
            <div className="mp-chance-toast__head">
              <Badge variant={drawnCard.deck === 'suerte' ? 'warn' : 'default'}>
                <Sparkles size={13} aria-hidden="true" />
                <span>{drawnCard.deck === 'suerte' ? 'Suerte' : 'Destino'}</span>
              </Badge>
              {onDismissCard && (
                <button
                  type="button"
                  className="mp-chance-toast__close"
                  onClick={onDismissCard}
                  aria-label="Cerrar tarjeta"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <h3 className="mp-chance-toast__title">{drawnCard.title}</h3>
            <p className="mp-chance-toast__desc">{drawnCard.description}</p>
          </div>
        )}

        <div className="mp-board-center__content">
          <div className="mp-center-top">
            <div className="mp-center-brand">
              <Badge variant="gold">
                {maxRounds > 0
                  ? `Vuelta ${roundCounter}/${maxRounds}`
                  : `Vuelta ${roundCounter}`}
              </Badge>
              {freeParkingEnabled && (
                <Badge variant="default">
                  <Coins size={13} aria-hidden="true" />
                  <span>Pozo: ${freeParkingPool}</span>
                </Badge>
              )}
            </div>
            <h2 className="mp-center-title">La Gran Ciudad</h2>
          </div>

          <div className="mp-center-dice">
            <DiceView dice={dice} isRolling={isRolling} />
            <div className="mp-center-turn-info">
              <span
                className="mp-turn-dot"
                style={{ backgroundColor: currentPlayer?.token.color }}
                aria-hidden="true"
              />
              <span>
                Turno de <strong>{currentPlayer?.name}</strong>
              </span>
            </div>
          </div>

          <div className="mp-center-event" role="status" aria-live="polite">
            {lastEvent}
          </div>

          <div className="mp-center-actions">
            {!isHumanTurn && (
              <Badge variant="gold">
                {turnPhase === 'moving'
                  ? `${currentPlayer?.name} avanzando...`
                  : `${currentPlayer?.name} está jugando su turno...`}
              </Badge>
            )}

            {isHumanTurn && turnPhase === 'moving' && (
              <Badge variant="gold">Avanzando en el tablero...</Badge>
            )}

            {isHumanTurn && turnPhase === 'awaiting_roll' && (
              <>
                {currentPlayer.inJail && (
                  <div className="mp-jail-actions">
                    {(currentPlayer.jailFreeCards || 0) > 0 && (
                      <Button variant="secondary" size="sm" onClick={onUseJailCard}>
                        <KeyRound size={15} />
                        <span>Usar pase libre</span>
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={currentPlayer.money < JAIL_BAIL}
                      onClick={onPayBail}
                    >
                      <Coins size={15} />
                      <span>Pagar fianza (${JAIL_BAIL})</span>
                    </Button>
                  </div>
                )}

                <Button variant="primary" size="lg" onClick={onRollDice}>
                  <Dices size={20} />
                  <span>
                    {currentPlayer.inJail ? 'Tirar para sacar dobles' : 'Tirar dados'}
                  </span>
                </Button>
              </>
            )}

            {isHumanTurn && turnPhase === 'awaiting_buy' && currentSpace && (
              <div className="mp-buy-actions">
                <Button
                  variant="primary"
                  size="md"
                  disabled={!canBuyCurrent}
                  onClick={onBuyProperty}
                >
                  <ShoppingBag size={17} />
                  <span>
                    Comprar {currentSpace.name} (${currentSpace.price})
                  </span>
                </Button>
                <Button variant="secondary" size="md" onClick={onSkipBuy}>
                  <span>No comprar</span>
                </Button>
              </div>
            )}

            {isHumanTurn && turnPhase === 'awaiting_debt' && (
              <div className="mp-debt-actions">
                <p className="mp-debt-alert">
                  Saldo negativo (<strong className="mono-num">${currentPlayer.money}</strong>).
                  Tocá tus propiedades para vender casas o hipotecar.
                </p>
                <div className="mp-buy-actions">
                  {currentPlayer.money >= 0 ? (
                    <Button variant="primary" size="md" onClick={onEndTurn}>
                      <span>Deuda saldada · Continuar</span>
                    </Button>
                  ) : (
                    <Button variant="danger" size="md" onClick={onDeclareBankruptcy}>
                      <span>Declararse en bancarrota</span>
                    </Button>
                  )}
                </div>
              </div>
            )}

            {isHumanTurn && turnPhase === 'turn_done' && (
              <div className="mp-done-actions">
                <span className="mp-done-hint">
                  <Building2 size={14} aria-hidden="true" />
                  <span>Tocá cualquier propiedad del tablero para gestionar casas o hipotecas.</span>
                </span>
                <Button variant="primary" size="lg" onClick={onEndTurn}>
                  <span>Terminar turno</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
