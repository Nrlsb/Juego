import { useEffect, useState } from 'react';
import { BookmarkCheck, Globe, LogIn, PlusCircle, RotateCcw } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import './OnlinePanel.css';

export function OnlinePanel({
  initialRoomCode = '',
  defaultPlayerName = '',
  savedRooms = [],
  errorMessage = '',
  isBusy = false,
  onCreateRoom,
  onJoinRoom,
  onRejoinSavedRoom,
}) {
  const [playerName, setPlayerName] = useState(defaultPlayerName);
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (defaultPlayerName && !playerName) {
      setPlayerName(defaultPlayerName);
    }
  }, [defaultPlayerName, playerName]);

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
            Creá una sala con código de 4 letras, compartí el link o el QR para jugar
            cada uno desde su propio celular o compu.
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

      {savedRooms.length > 0 && (
        <div className="online-panel__saved">
          <div className="online-panel__saved-title">
            <BookmarkCheck size={16} aria-hidden="true" />
            <span>Tus salas guardadas para retomar</span>
          </div>
          <div className="online-panel__saved-list">
            {savedRooms.map((sr) => (
              <div key={sr.code} className="online-panel__saved-item">
                <div>
                  <strong>{sr.savedLabel}</strong>
                  <span className="online-panel__saved-meta">
                    Código {sr.code} · {sr.playersNames?.join(', ')}
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isBusy || !playerName.trim()}
                  onClick={() =>
                    onRejoinSavedRoom?.({ code: sr.code, playerName })
                  }
                >
                  <RotateCcw size={14} />
                  <span>Retomar</span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="online-panel__error" role="alert">
          {errorMessage}
        </div>
      )}
    </section>
  );
}
