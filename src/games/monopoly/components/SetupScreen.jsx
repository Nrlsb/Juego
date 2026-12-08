import { Bot, Play, Plus, Trash2, User } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { PLAYER_TOKENS } from '../data/board';
import { TokenArtwork } from './MonopolyArt';

const BOT_NAMES = ['Bot Sofía', 'Bot Lucas', 'Bot Valentín'];

export function SetupScreen({
  players,
  onPlayersChange,
  config,
  onConfigChange,
  onStartGame,
}) {
  const handleAddPlayer = (type) => {
    if (players.length >= 4) return;
    const nextIdx = players.length;
    const usedNames = new Set(players.map((p) => p.name.toLowerCase()));
    let name = `Jugador ${nextIdx + 1}`;
    if (type === 'bot') {
      name =
        BOT_NAMES.find((n) => !usedNames.has(n.toLowerCase())) ||
        `Bot ${nextIdx + 1}`;
    }

    onPlayersChange([
      ...players,
      {
        id: `mp_p_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name,
        type,
      },
    ]);
  };

  const handleUpdatePlayer = (id, patch) => {
    onPlayersChange(players.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const handleRemovePlayer = (id) => {
    if (players.length <= 2) return;
    onPlayersChange(players.filter((p) => p.id !== id));
  };

  return (
    <div className="mp-setup-grid">
      <Card>
        <CardHeader>
          <div className="mp-section-head">
            <div>
              <CardTitle>Jugadores en la ciudad</CardTitle>
              <CardSubtitle>
                De 2 a 4 participantes combinando humanos y Bots.
              </CardSubtitle>
            </div>
            <Badge variant="felt">{players.length}/4</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <ul className="mp-player-list" role="list">
            {players.map((player, idx) => {
              const token = PLAYER_TOKENS[idx % PLAYER_TOKENS.length];
              return (
                <li key={player.id} className="mp-player-setup-row">
                  <span
                    className="mp-setup-token"
                    style={{ backgroundColor: token.color }}
                    title={`Ficha ${token.pieceName || token.label}`}
                    aria-hidden="true"
                  >
                    <TokenArtwork tokenId={token.id} size={18} />
                  </span>

                  <div className="mp-player-setup-fields">
                    <label className="sr-only" htmlFor={`mp-name-${player.id}`}>
                      Nombre del jugador {idx + 1}
                    </label>
                    <input
                      id={`mp-name-${player.id}`}
                      type="text"
                      maxLength={18}
                      className="mp-input"
                      value={player.name}
                      placeholder={`Jugador ${idx + 1}`}
                      onChange={(e) =>
                        handleUpdatePlayer(player.id, { name: e.target.value })
                      }
                    />

                    <label className="sr-only" htmlFor={`mp-type-${player.id}`}>
                      Tipo del jugador {idx + 1}
                    </label>
                    <select
                      id={`mp-type-${player.id}`}
                      className="mp-select"
                      value={player.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        handleUpdatePlayer(player.id, {
                          type: nextType,
                          name:
                            nextType === 'bot' && player.name.startsWith('Jugador')
                              ? `Bot ${idx + 1}`
                              : nextType === 'human' && player.name.startsWith('Bot')
                                ? `Jugador ${idx + 1}`
                                : player.name,
                        });
                      }}
                    >
                      <option value="human">Humano</option>
                      <option value="bot">Bot (IA)</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="mp-icon-remove"
                    disabled={players.length <= 2}
                    onClick={() => handleRemovePlayer(player.id)}
                    aria-label={`Quitar a ${player.name || `Jugador ${idx + 1}`}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mp-add-actions">
            <Button
              variant="secondary"
              size="sm"
              disabled={players.length >= 4}
              onClick={() => handleAddPlayer('human')}
            >
              <Plus size={16} />
              <User size={15} />
              <span>Sumar humano</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={players.length >= 4}
              onClick={() => handleAddPlayer('bot')}
            >
              <Plus size={16} />
              <Bot size={15} />
              <span>Sumar Bot</span>
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="mp-setup-side">
        <Card>
          <CardHeader>
            <CardTitle>Reglas de la partida</CardTitle>
            <CardSubtitle>Elegí la duración y el capital inicial.</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="mp-options-stack">
              <div className="mp-option-group">
                <span className="mp-option-label">Dinero inicial</span>
                <div className="mp-pill-group" role="group" aria-label="Dinero inicial">
                  {[
                    { value: 1200, label: '$1.200 (Rápido)' },
                    { value: 1500, label: '$1.500 (Clásico)' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`mp-pill-btn ${config.startingMoney === opt.value ? 'is-active' : ''}`}
                      onClick={() =>
                        onConfigChange({ ...config, startingMoney: opt.value })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mp-option-group">
                <span className="mp-option-label">Duración máxima</span>
                <div className="mp-pill-group" role="group" aria-label="Duración máxima">
                  {[
                    { value: 15, label: '15 vueltas' },
                    { value: 25, label: '25 vueltas' },
                    { value: 0, label: 'Hasta bancarrota' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`mp-pill-btn ${config.maxRounds === opt.value ? 'is-active' : ''}`}
                      onClick={() =>
                        onConfigChange({ ...config, maxRounds: opt.value })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="mp-checkbox-row" htmlFor="mp-free-parking">
                <input
                  id="mp-free-parking"
                  type="checkbox"
                  checked={config.freeParkingPool}
                  onChange={(e) =>
                    onConfigChange({
                      ...config,
                      freeParkingPool: e.target.checked,
                    })
                  }
                />
                <span>
                  Pozo acumulado en Estacionamiento Libre (impuestos y multas)
                </span>
              </label>
            </div>
          </CardBody>
        </Card>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={players.length < 2}
          onClick={onStartGame}
        >
          <Play size={20} />
          <span>Abrir tablero y empezar</span>
        </Button>
      </div>
    </div>
  );
}
