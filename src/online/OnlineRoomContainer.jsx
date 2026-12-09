import { Suspense, lazy } from 'react';
import { Bookmark, BookmarkCheck, LogOut, Radio } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { OnlineLobby } from './OnlineLobby';
import './OnlineRoomContainer.css';

const OnlineTuttiFrutti = lazy(() =>
  import('./games/OnlineTuttiFrutti').then((m) => ({ default: m.OnlineTuttiFrutti }))
);
const OnlineQuienSoy = lazy(() =>
  import('./games/OnlineQuienSoy').then((m) => ({ default: m.OnlineQuienSoy }))
);
const OnlineMonopoly = lazy(() =>
  import('./games/OnlineMonopoly').then((m) => ({ default: m.OnlineMonopoly }))
);
const OnlineAdivinaPelicula = lazy(() =>
  import('./games/OnlineAdivinaPelicula').then((m) => ({
    default: m.OnlineAdivinaPelicula,
  }))
);
const OnlineDtLiga = lazy(() =>
  import('./games/OnlineDtLiga').then((m) => ({ default: m.OnlineDtLiga }))
);
const OnlineImpostor = lazy(() =>
  import('./games/OnlineImpostor').then((m) => ({ default: m.OnlineImpostor }))
);
const OnlineAdivinaFutbolista = lazy(() =>
  import('./games/OnlineAdivinaFutbolista').then((m) => ({
    default: m.OnlineAdivinaFutbolista,
  }))
);

const QUICK_REACTIONS = ['😂', '🔥', '👏', '😱', '🎉', '❤️'];

export function OnlineRoomContainer({
  room,
  myPlayerId,
  onlinePlayerIds = [],
  reactions = [],
  notice,
  onUpdateConfig,
  onStartGame,
  onGameAction,
  onReturnLobby,
  onLeaveRoom,
  onSaveRoom,
  onSendReaction,
}) {
  const isHost = room.hostId === myPlayerId;
  const liveCount = onlinePlayerIds.length || room.players.length;

  return (
    <div className="online-room-wrapper">
      {reactions.length > 0 && (
        <div className="online-reactions-stage" aria-live="polite">
          {reactions.map((item) => (
            <div key={item.id} className="online-reaction-bubble">
              <span className="online-reaction-emoji">{item.emoji}</span>
              <span className="online-reaction-author">{item.playerName}</span>
            </div>
          ))}
        </div>
      )}

      {room.phase === 'lobby' || !room.gameState ? (
        <OnlineLobby
          room={room}
          myPlayerId={myPlayerId}
          onlinePlayerIds={onlinePlayerIds}
          notice={notice}
          onUpdateConfig={onUpdateConfig}
          onStartGame={onStartGame}
          onLeaveRoom={onLeaveRoom}
        />
      ) : (
        <div>
          <div className="online-room-bar">
            <div className="online-room-bar__info">
              <Badge variant="success">
                <Radio size={13} aria-hidden="true" />
                <span>Sala {room.code}</span>
              </Badge>
              <Badge variant="gold">
                {liveCount}/{room.players.length} en línea
              </Badge>
              {isHost && <Badge variant="felt">Anfitrión</Badge>}
              {room.isSaved && <Badge variant="success">Sala guardada</Badge>}
            </div>

            <div className="online-room-bar__reactions" aria-label="Reacciones rápidas">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="online-react-btn"
                  onClick={() => onSendReaction?.(emoji)}
                  aria-label={`Enviar reacción ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="online-room-bar__actions">
              {isHost && onSaveRoom && (
                <Button
                  variant={room.isSaved ? 'felt' : 'gold'}
                  size="sm"
                  onClick={onSaveRoom}
                >
                  {room.isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                  <span>{room.isSaved ? 'Guardada' : 'Guardar sala'}</span>
                </Button>
              )}
              {isHost && (
                <Button variant="secondary" size="sm" onClick={onReturnLobby}>
                  Lobby de la sala
                </Button>
              )}
              <Button variant="danger" size="sm" onClick={onLeaveRoom}>
                <LogOut size={15} />
                <span>Salir</span>
              </Button>
            </div>
          </div>

          {notice && (
            <div className="online-panel__error" role="status" style={{ marginBottom: '1rem' }}>
              {notice}
            </div>
          )}

          <Suspense
            fallback={
              <div className="online-loading-box">Cargando juego de la sala...</div>
            }
          >
            {room.gameState.gameId === 'tutti-frutti' && (
              <OnlineTuttiFrutti
                gameState={room.gameState}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}

            {room.gameState.gameId === 'quien-soy' && (
              <OnlineQuienSoy
                gameState={room.gameState}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}

            {room.gameState.gameId === 'monopoly' && (
              <OnlineMonopoly
                gameState={room.gameState}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}

            {room.gameState.gameId === 'adivina-pelicula' && (
              <OnlineAdivinaPelicula
                gameState={room.gameState}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}

            {room.gameState.gameId === 'dt-liga' && (
              <OnlineDtLiga
                gameState={room.gameState}
                players={room.players}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
              />
            )}

            {room.gameState.gameId === 'el-impostor' && (
              <OnlineImpostor
                gameState={room.gameState}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}

            {room.gameState.gameId === 'adivina-futbolista' && (
              <OnlineAdivinaFutbolista
                gameState={room.gameState}
                myPlayerId={myPlayerId}
                isHost={isHost}
                onAction={onGameAction}
                onReturnLobby={onReturnLobby}
              />
            )}
          </Suspense>
        </div>
      )}
    </div>
  );
}
