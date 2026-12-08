import { useState } from 'react';
import { Bot, Plus, Play, Trash2, User, Check, Sparkles } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';

const BOT_NAMES = ['Bot Sofía', 'Bot Lucas', 'Bot Valentín', 'Bot Camila', 'Bot Mateo'];

export function SetupScreen({
  players,
  onPlayersChange,
  config,
  onConfigChange,
  availableCategories,
  onAddCustomCategory,
  onStartGame,
}) {
  const [customCategoryName, setCustomCategoryName] = useState('');

  const selectedCount = config.categoryIds.length;
  const canStart = players.length >= 2 && selectedCount >= 3;

  const handleAddPlayer = (type) => {
    if (players.length >= 6) return;
    const nextIndex = players.length + 1;
    const usedNames = new Set(players.map((p) => p.name.toLowerCase()));
    let name = `Jugador ${nextIndex}`;
    if (type === 'bot') {
      name =
        BOT_NAMES.find((n) => !usedNames.has(n.toLowerCase())) ||
        `Bot ${nextIndex}`;
    }

    onPlayersChange([
      ...players,
      {
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        type,
        difficulty: 'normal',
      },
    ]);
  };

  const handleUpdatePlayer = (id, patch) => {
    onPlayersChange(
      players.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  };

  const handleRemovePlayer = (id) => {
    if (players.length <= 2) return;
    onPlayersChange(players.filter((p) => p.id !== id));
  };

  const handleToggleCategory = (catId) => {
    const exists = config.categoryIds.includes(catId);
    if (exists) {
      if (config.categoryIds.length <= 3) return;
      onConfigChange({
        ...config,
        categoryIds: config.categoryIds.filter((id) => id !== catId),
      });
    } else {
      if (config.categoryIds.length >= 8) return;
      onConfigChange({
        ...config,
        categoryIds: [...config.categoryIds, catId],
      });
    }
  };

  const handleCreateCustomCategory = (event) => {
    event.preventDefault();
    const trimmed = customCategoryName.trim();
    if (!trimmed) return;
    onAddCustomCategory(trimmed);
    setCustomCategoryName('');
  };

  return (
    <div className="tf-setup-grid">
      <Card>
        <CardHeader>
          <div className="tf-section-head">
            <div>
              <CardTitle>Jugadores en la mesa</CardTitle>
              <CardSubtitle>
                Agregá entre 2 y 6 participantes. Podés combinar humanos y Bots.
              </CardSubtitle>
            </div>
            <Badge variant="felt">{players.length}/6</Badge>
          </div>
        </CardHeader>
        <CardBody>
          <ul className="tf-player-list" role="list">
            {players.map((player, index) => (
              <li key={player.id} className="tf-player-row">
                <div className="tf-player-row__avatar" aria-hidden="true">
                  {player.type === 'bot' ? <Bot size={18} /> : <User size={18} />}
                </div>

                <div className="tf-player-row__fields">
                  <label className="sr-only" htmlFor={`player-name-${player.id}`}>
                    Nombre del jugador {index + 1}
                  </label>
                  <input
                    id={`player-name-${player.id}`}
                    type="text"
                    className="tf-input"
                    maxLength={20}
                    value={player.name}
                    placeholder={`Jugador ${index + 1}`}
                    onChange={(e) =>
                      handleUpdatePlayer(player.id, { name: e.target.value })
                    }
                  />

                  <div className="tf-player-row__controls">
                    <label className="sr-only" htmlFor={`player-type-${player.id}`}>
                      Tipo de jugador {index + 1}
                    </label>
                    <select
                      id={`player-type-${player.id}`}
                      className="tf-select"
                      value={player.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        handleUpdatePlayer(player.id, {
                          type: nextType,
                          name:
                            nextType === 'bot' && player.name.startsWith('Jugador')
                              ? `Bot ${index + 1}`
                              : nextType === 'human' && player.name.startsWith('Bot')
                                ? `Jugador ${index + 1}`
                                : player.name,
                        });
                      }}
                    >
                      <option value="human">Humano</option>
                      <option value="bot">Bot (IA)</option>
                    </select>

                    {player.type === 'bot' && (
                      <>
                        <label
                          className="sr-only"
                          htmlFor={`player-diff-${player.id}`}
                        >
                          Dificultad de {player.name}
                        </label>
                        <select
                          id={`player-diff-${player.id}`}
                          className="tf-select"
                          value={player.difficulty || 'normal'}
                          onChange={(e) =>
                            handleUpdatePlayer(player.id, {
                              difficulty: e.target.value,
                            })
                          }
                        >
                          <option value="facil">Fácil</option>
                          <option value="normal">Normal</option>
                          <option value="dificil">Difícil</option>
                        </select>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="tf-icon-remove"
                  disabled={players.length <= 2}
                  onClick={() => handleRemovePlayer(player.id)}
                  aria-label={`Quitar a ${player.name || `Jugador ${index + 1}`}`}
                  title={
                    players.length <= 2
                      ? 'Se necesitan al menos 2 jugadores'
                      : 'Quitar jugador'
                  }
                >
                  <Trash2 size={17} />
                </button>
              </li>
            ))}
          </ul>

          <div className="tf-add-player-actions">
            <Button
              variant="secondary"
              size="sm"
              disabled={players.length >= 6}
              onClick={() => handleAddPlayer('human')}
            >
              <Plus size={16} />
              <span>Sumar humano</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={players.length >= 6}
              onClick={() => handleAddPlayer('bot')}
            >
              <Bot size={16} />
              <span>Sumar Bot</span>
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className="tf-setup-side">
        <Card>
          <CardHeader>
            <CardTitle>Reglas de la partida</CardTitle>
            <CardSubtitle>Ajustá el ritmo del juego antes de girar la letra.</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="tf-options-stack">
              <div className="tf-option-group">
                <span className="tf-option-label">Cantidad de rondas</span>
                <div className="tf-pill-group" role="group" aria-label="Cantidad de rondas">
                  {[3, 5, 8].map((rounds) => (
                    <button
                      key={rounds}
                      type="button"
                      className={`tf-pill-btn ${config.rounds === rounds ? 'is-active' : ''}`}
                      onClick={() => onConfigChange({ ...config, rounds })}
                    >
                      {rounds} rondas
                    </button>
                  ))}
                </div>
              </div>

              <div className="tf-option-group">
                <span className="tf-option-label">Tiempo por turno</span>
                <div className="tf-pill-group" role="group" aria-label="Tiempo por turno">
                  {[
                    { value: 45, label: '45s' },
                    { value: 60, label: '60s' },
                    { value: 90, label: '90s' },
                    { value: 0, label: 'Sin límite' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`tf-pill-btn ${config.turnSeconds === opt.value ? 'is-active' : ''}`}
                      onClick={() =>
                        onConfigChange({ ...config, turnSeconds: opt.value })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="tf-checkbox-row" htmlFor="toggle-hard-letters">
                <input
                  id="toggle-hard-letters"
                  type="checkbox"
                  checked={config.includeHardLetters}
                  onChange={(e) =>
                    onConfigChange({
                      ...config,
                      includeHardLetters: e.target.checked,
                    })
                  }
                />
                <span>Incluir letras difíciles (K, W, X, Y, Z)</span>
              </label>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="tf-section-head">
              <div>
                <CardTitle>Categorías</CardTitle>
                <CardSubtitle>Elegí entre 3 y 8 para esta partida.</CardSubtitle>
              </div>
              <Badge variant={selectedCount >= 3 ? 'gold' : 'danger'}>
                {selectedCount}/8 elegidas
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            <div className="tf-category-chips">
              {availableCategories.map((category) => {
                const active = config.categoryIds.includes(category.id);
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={active}
                    className={`tf-cat-chip ${active ? 'is-active' : ''}`}
                    onClick={() => handleToggleCategory(category.id)}
                  >
                    {active && <Check size={14} aria-hidden="true" />}
                    <span>{category.label}</span>
                  </button>
                );
              })}
            </div>

            <form className="tf-custom-cat-form" onSubmit={handleCreateCustomCategory}>
              <label className="sr-only" htmlFor="custom-category-input">
                Agregar categoría personalizada
              </label>
              <input
                id="custom-category-input"
                type="text"
                className="tf-input"
                maxLength={28}
                value={customCategoryName}
                placeholder="Nueva categoría (ej: Banda de rock)..."
                onChange={(e) => setCustomCategoryName(e.target.value)}
              />
              <Button
                type="submit"
                variant="secondary"
                size="sm"
                disabled={!customCategoryName.trim() || config.categoryIds.length >= 8}
              >
                <Sparkles size={15} />
                <span>Crear</span>
              </Button>
            </form>
          </CardBody>
        </Card>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canStart}
          onClick={onStartGame}
        >
          <Play size={20} />
          <span>Comenzar partida ({config.rounds} rondas)</span>
        </Button>
      </div>
    </div>
  );
}
