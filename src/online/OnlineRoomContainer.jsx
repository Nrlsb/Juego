import { LogOut, Radio } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { OnlineLobby } from './OnlineLobby';
import { OnlineTuttiFrutti } from './games/OnlineTuttiFrutti';
import { OnlineQuienSoy } from './games/OnlineQuienSoy';
import { OnlineMonopoly } from './games/OnlineMonopoly';
import { OnlineAdivinaPelicula } from './games/OnlineAdivinaPelicula';
import { OnlineDtLiga } from './games/OnlineDtLiga';
import './OnlineRoomContainer.css';

export function OnlineRoomContainer({
  room,
  myPlayerId,
  notice,
  onUpdateConfig,
  onStartGame,
  onGameAction,
  onReturnLobby,
  onLeaveRoom,
}) {
  const isHost = room.hostId === myPlayerId;

  if (room.phase === 'lobby' || !room.gameState) {
    return (
      <OnlineLobby
        room={room}
        myPlayerId={myPlayerId}
        notice={notice}
        onUpdateConfig={onUpdateConfig}
        onStartGame={onStartGame}
        onLeaveRoom={onLeaveRoom}
      />
    );
  }

  return (
    <div>
      <div className="online-room-bar">
        <div className="online-room-bar__info">
          <Badge variant="success">
            <Radio size={13} aria-hidden="true" />
            <span>Sala {room.code}</span>
          </Badge>
          <Badge variant="gold">{room.players.length} conectados</Badge>
          {isHost && <Badge variant="felt">Anfitrión</Badge>}
        </div>

        <div className="online-room-bar__actions">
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
    </div>
  );
}
