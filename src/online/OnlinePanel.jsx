import { useEffect, useState } from 'react';
import { Globe, LogIn, PlusCircle } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import './OnlinePanel.css';

export function OnlinePanel({
  initialRoomCode = '',
  errorMessage = '',
  isBusy = false,
  onCreateRoom,
  onJoinRoom,
}) {
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  const handleJoinSubmit = (event) => {
    event.preventDefault();
    onJoinRoom({ code: roomCode, playerName });
  };

  return (
    <section className="online-panel" aria-labelledby="online-panel-heading">
      <div className="online-panel__head">
        <div>
          <h2 id="online-panel-heading" className="online-panel__title">
            <Globe size={21} aria-hidden="true" />
            <span>Jugar Online en Salas (Multi-dispositivo)</span>
          </h2>
          <p className="online-panel__sub">
            Creá una sala con código de 4 letras y compartí el link para jugar cada
            uno desde su propio celular o compu.
          </p>
        </div>
        <Badge variant="gold">Tiempo real · Supabase</Badge>
      </div>

      <div className="online-panel__grid">
        <div className="online-panel__field">
          <label htmlFor="online-player-name" className="online-panel__label">
            Tu nombre en la mesa
          </label>
          <input
            id="online-player-name"
            type="text"
            maxLength={20}
            className="online-panel__input"
            value={playerName}
            placeholder="Ej: Martín, Sofía..."
            onChange={(e) => setPlayerName(e.target.value)}
          />
        </div>

        <div className="online-panel__actions">
          <Button
            variant="primary"
            size="md"
            disabled={isBusy || !playerName.trim()}
            onClick={() => onCreateRoom({ playerName, gameId: 'tutti-frutti' })}
          >
            <PlusCircle size={18} />
            <span>{isBusy ? 'Conectando...' : 'Crear sala nueva'}</span>
          </Button>

          <form className="online-panel__join-form" onSubmit={handleJoinSubmit}>
            <label htmlFor="online-room-code" className="sr-only">
              Código de sala de 4 letras
            </label>
            <input
              id="online-room-code"
              type="text"
              maxLength={4}
              className="online-panel__input online-panel__code-input"
              value={roomCode}
              placeholder="ABCD"
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            />
            <Button
              type="submit"
              variant="felt"
              size="md"
              disabled={isBusy || !playerName.trim() || roomCode.trim().length < 4}
            >
              <LogIn size={17} />
              <span>Unirme</span>
            </Button>
          </form>
        </div>
      </div>

      {errorMessage && (
        <div className="online-panel__error" role="alert">
          {errorMessage}
        </div>
      )}
    </section>
  );
}
