import { useEffect, useRef, useState } from 'react';
import { BOARD_SPACES } from '../../games/monopoly/data/board';
import { BoardGrid } from '../../games/monopoly/components/BoardGrid';
import { PlayerSidebar } from '../../games/monopoly/components/PlayerSidebar';
import { PropertyModal } from '../../games/monopoly/components/PropertyModal';
import { GameOverScreen } from '../../games/monopoly/components/GameOverScreen';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import '../../games/monopoly/MonopolyGame.css';

function parseChanceEvent(eventText = '') {
  const match = eventText.match(
    /sacó\s+(Suerte|Destino):\s+"([^"]+)"\s+—\s+(.+)$/i
  );
  if (!match) return null;
  return {
    deck: match[1].toLowerCase() === 'suerte' ? 'suerte' : 'destino',
    title: match[2],
    description: match[3],
  };
}

export function OnlineMonopoly({
  gameState,
  myPlayerId,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [selectedSpaceId, setSelectedSpaceId] = useState(null);
  const [onlineRolling, setOnlineRolling] = useState(false);
  const [drawnCard, setDrawnCard] = useState(null);
  const prevLastEventRef = useRef(gameState.lastEvent);
  const rollTimeoutRef = useRef(null);

  useEffect(() => {
    if (gameState.lastEvent !== prevLastEventRef.current) {
      prevLastEventRef.current = gameState.lastEvent;
      const parsed = parseChanceEvent(gameState.lastEvent);
      setDrawnCard(parsed);
    }
  }, [gameState.lastEvent]);

  useEffect(() => () => {
    if (rollTimeoutRef.current) {
      window.clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;
    }
  }, []);

  if (gameState.phase === 'finished') {
    return (
      <div className="mp-game">
        <GameOverScreen
          players={gameState.players}
          propertiesState={gameState.propertiesState}
          endReason={gameState.endReason}
          onRematch={() => {
            if (isHost) onAction('rematch');
          }}
          onBackToSetup={() => {
            if (isHost) onReturnLobby();
          }}
          onBackToHub={onReturnLobby}
        />
        {!isHost && (
          <div style={{ textAlign: 'center' }}>
            <Badge variant="gold">
              Esperando a que el anfitrión inicie la revancha o vuelva al lobby.
            </Badge>
          </div>
        )}
      </div>
    );
  }

  // Adaptamos los jugadores para que BoardGrid y PropertyModal solo habiliten controles al dueño del turno en su dispositivo
  const viewPlayers = gameState.players.map((p) => ({
    ...p,
    type: p.id === myPlayerId ? 'human' : 'remote',
  }));

  const currentPlayer = viewPlayers[gameState.currentPlayerIndex];
  const inspectedSpace =
    selectedSpaceId !== null ? BOARD_SPACES[selectedSpaceId] : null;
  const canManageNow =
    gameState.turnPhase === 'awaiting_roll' ||
    gameState.turnPhase === 'turn_done' ||
    gameState.turnPhase === 'awaiting_debt';

  const handleOnlineRoll = () => {
    setDrawnCard(null);
    setOnlineRolling(true);
    if (rollTimeoutRef.current) window.clearTimeout(rollTimeoutRef.current);
    rollTimeoutRef.current = window.setTimeout(() => {
      setOnlineRolling(false);
    }, 360);
    onAction('roll');
  };

  return (
    <div className="mp-game">
      <div className="mp-play-layout">
        <BoardGrid
          players={viewPlayers}
          propertiesState={gameState.propertiesState}
          currentPlayer={currentPlayer}
          turnPhase={gameState.turnPhase}
          dice={gameState.dice}
          isRolling={onlineRolling}
          freeParkingPool={gameState.freeParkingPool}
          freeParkingEnabled={gameState.freeParkingEnabled}
          lastEvent={gameState.lastEvent}
          drawnCard={drawnCard}
          landedSpaceId={currentPlayer?.position ?? null}
          roundCounter={gameState.roundCounter}
          maxRounds={gameState.maxRounds}
          onDismissCard={() => setDrawnCard(null)}
          onSelectSpace={setSelectedSpaceId}
          onRollDice={handleOnlineRoll}
          onPayBail={() => onAction('pay_bail')}
          onUseJailCard={() => onAction('use_jail_card')}
          onBuyProperty={() => onAction('buy')}
          onSkipBuy={() => onAction('skip_buy')}
          onEndTurn={() => onAction('end_turn')}
          onDeclareBankruptcy={() => onAction('bankrupt')}
        />

        <PlayerSidebar
          players={viewPlayers}
          currentPlayerIndex={gameState.currentPlayerIndex}
          propertiesState={gameState.propertiesState}
          eventLog={gameState.eventLog}
          onSelectSpace={setSelectedSpaceId}
        />
      </div>

      {isHost && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="ghost" size="sm" onClick={onReturnLobby}>
            Volver al lobby de la sala
          </Button>
        </div>
      )}

      <PropertyModal
        space={inspectedSpace}
        propertiesState={gameState.propertiesState}
        players={viewPlayers}
        currentPlayer={currentPlayer}
        canManageNow={canManageNow}
        onClose={() => setSelectedSpaceId(null)}
        onBuildHouse={(spaceId) => onAction('build_house', { spaceId })}
        onSellHouse={(spaceId) => onAction('sell_house', { spaceId })}
        onMortgage={(spaceId) => onAction('mortgage', { spaceId })}
        onUnmortgage={(spaceId) => onAction('unmortgage', { spaceId })}
      />
    </div>
  );
}
