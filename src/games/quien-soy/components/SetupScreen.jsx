import { Check, HelpCircle, Play, Plus, Trash2, User, Users, Zap } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { CHARACTER_CATEGORIES, CHARACTERS } from '../data/characters';

const MODES = [
  {
    id: 'classic',
    title: 'Clásico en grupo',
    desc: 'Cada jugador hace preguntas de Sí o No al grupo para descubrir su tarjeta secreta.',
    playersHint: '2 a 8 jugadores',
    icon: Users,
  },
  {
    id: 'blitz',
    title: 'Ráfaga contrarreloj',
    desc: 'Estilo Heads Up: el grupo da pistas rápidas mientras intentás acertar el máximo posible.',
    playersHint: '2 a 8 jugadores',
    icon: Zap,
  },
  {
    id: 'solo',
    title: 'Modo Adivinador',
    desc: 'Jugá de a 1 contra La Mesa: hacé 18 preguntas de Sí/No, destrabá pistas y descubrí al personaje secreto.',
    playersHint: '1 jugador',
    icon: User,
  },
];

export function SetupScreen({
  players,
  onPlayersChange,
  config,
  onConfigChange,
  onStartGame,
}) {
  const isGroupMode = config.mode !== 'solo';
  const needsCategories = config.mode !== 'classic' || !config.manualAssign;
  const categoryCounts = CHARACTER_CATEGORIES.reduce((acc, cat) => {
    acc[cat.id] = CHARACTERS.filter((c) => c.category === cat.id).length;
    return acc;
  }, {});
  const activeCharactersCount = CHARACTERS.filter((c) =>
    config.categoryIds.includes(c.category)
  ).length;
  const canStart =
    (!isGroupMode || players.length >= 2) &&
    (!needsCategories || config.categoryIds.length >= 1);

  const handleAddPlayer = () => {
    if (players.length >= 8) return;
    onPlayersChange([
      ...players,
      {
        id: `qs_p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Jugador ${players.length + 1}`,
      },
    ]);
  };

  const handleUpdatePlayerName = (id, name) => {
    onPlayersChange(players.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const handleRemovePlayer = (id) => {
    if (players.length <= 2) return;
    onPlayersChange(players.filter((p) => p.id !== id));
  };

  const handleToggleCategory = (categoryId) => {
    const exists = config.categoryIds.includes(categoryId);
    if (exists) {
      if (config.categoryIds.length <= 1) return;
      onConfigChange({
        ...config,
        categoryIds: config.categoryIds.filter((id) => id !== categoryId),
      });
    } else {
      onConfigChange({
        ...config,
        categoryIds: [...config.categoryIds, categoryId],
      });
    }
  };

  return (
    <div className="qs-setup-wrap">
      <Card>
        <CardHeader>
          <CardTitle>Elegí cómo jugar</CardTitle>
          <CardSubtitle>
            Tres modos pensados tanto para juntadas como para jugar por tu cuenta.
          </CardSubtitle>
        </CardHeader>
        <CardBody>
          <div className="qs-modes-grid" role="radiogroup" aria-label="Modo de juego">
            {MODES.map((mode) => {
              const Icon = mode.icon;
              const selected = config.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`qs-mode-card ${selected ? 'is-selected' : ''}`}
                  onClick={() => onConfigChange({ ...config, mode: mode.id })}
                >
                  <div className="qs-mode-card__top">
                    <span className="qs-mode-card__icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <Badge variant={selected ? 'gold' : 'default'}>
                      {mode.playersHint}
                    </Badge>
                  </div>
                  <h3 className="qs-mode-card__title">{mode.title}</h3>
                  <p className="qs-mode-card__desc">{mode.desc}</p>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <div className="qs-setup-grid">
        {isGroupMode ? (
          <Card>
            <CardHeader>
              <div className="qs-section-head">
                <div>
                  <CardTitle>Jugadores en la mesa</CardTitle>
                  <CardSubtitle>Agregá entre 2 y 8 participantes.</CardSubtitle>
                </div>
                <Badge variant="felt">{players.length}/8</Badge>
              </div>
            </CardHeader>
            <CardBody>
              <ul className="qs-player-list" role="list">
                {players.map((player, index) => (
                  <li key={player.id} className="qs-player-row">
                    <span className="qs-player-num" aria-hidden="true">
                      {index + 1}
                    </span>
                    <label className="sr-only" htmlFor={`qs-player-${player.id}`}>
                      Nombre del jugador {index + 1}
                    </label>
                    <input
                      id={`qs-player-${player.id}`}
                      type="text"
                      maxLength={20}
                      className="qs-input"
                      value={player.name}
                      placeholder={`Jugador ${index + 1}`}
                      onChange={(e) =>
                        handleUpdatePlayerName(player.id, e.target.value)
                      }
                    />
                    <button
                      type="button"
                      className="qs-icon-remove"
                      disabled={players.length <= 2}
                      onClick={() => handleRemovePlayer(player.id)}
                      aria-label={`Quitar a ${player.name || `Jugador ${index + 1}`}`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="qs-add-row">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={players.length >= 8}
                  onClick={handleAddPlayer}
                >
                  <Plus size={16} />
                  <span>Sumar jugador</span>
                </Button>
              </div>
            </CardBody>
          </Card>
        ) : (
          <Card variant="subtle">
            <CardHeader>
              <CardTitle>Modo Adivinador (1 jugador)</CardTitle>
              <CardSubtitle>
                Consultá características de Sí/No, destrabá pistas y adiviná el personaje.
              </CardSubtitle>
            </CardHeader>
            <CardBody>
              <div className="qs-solo-box">
                <HelpCircle size={28} aria-hidden="true" />
                <div>
                  <p className="qs-solo-box__title">¿Cómo se juega y puntúa?</p>
                  <p className="qs-solo-box__text">
                    Cada tarjeta vale <strong>100 puntos</strong>. Tenés{' '}
                    <strong>18 preguntas de Sí/No gratis</strong> (con resumen de
                    deducciones) y hasta <strong>4 pistas progresivas</strong> incluyendo
                    las letras ocultas (<strong>-20 pts</strong> cada una). Podés responder
                    escribiendo o eligiendo entre 4 opciones, sumar{' '}
                    <strong>+20 pts</strong> en Modo Misterio y <strong>+10 pts</strong>{' '}
                    de bonus desde 3 aciertos seguidos.
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
        )}

        <div className="qs-setup-side">
          <Card>
            <CardHeader>
              <CardTitle>Opciones del modo</CardTitle>
              <CardSubtitle>Personalizá rondas y tiempos.</CardSubtitle>
            </CardHeader>
            <CardBody>
              <div className="qs-options-stack">
                {isGroupMode && (
                  <div className="qs-option-group">
                    <span className="qs-option-label">Vueltas por jugador</span>
                    <div
                      className="qs-pill-group"
                      role="group"
                      aria-label="Vueltas por jugador"
                    >
                      {[1, 2, 3].map((rounds) => (
                        <button
                          key={rounds}
                          type="button"
                          className={`qs-pill-btn ${config.roundsPerPlayer === rounds ? 'is-active' : ''}`}
                          onClick={() =>
                            onConfigChange({ ...config, roundsPerPlayer: rounds })
                          }
                        >
                          {rounds} {rounds === 1 ? 'vuelta' : 'vueltas'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {config.mode === 'classic' && (
                  <>
                    <div className="qs-option-group">
                      <span className="qs-option-label">Tiempo por turno</span>
                      <div
                        className="qs-pill-group"
                        role="group"
                        aria-label="Tiempo por turno"
                      >
                        {[
                          { value: 0, label: 'Sin límite' },
                          { value: 90, label: '90s' },
                          { value: 120, label: '120s' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`qs-pill-btn ${config.classicSeconds === opt.value ? 'is-active' : ''}`}
                            onClick={() =>
                              onConfigChange({ ...config, classicSeconds: opt.value })
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="qs-checkbox-row" htmlFor="qs-manual-assign">
                      <input
                        id="qs-manual-assign"
                        type="checkbox"
                        checked={config.manualAssign}
                        onChange={(e) =>
                          onConfigChange({
                            ...config,
                            manualAssign: e.target.checked,
                          })
                        }
                      />
                      <span>
                        Escribir personajes entre ustedes (asignación manual secreta)
                      </span>
                    </label>
                  </>
                )}

                {config.mode === 'blitz' && (
                  <div className="qs-option-group">
                    <span className="qs-option-label">Duración de cada ráfaga</span>
                    <div
                      className="qs-pill-group"
                      role="group"
                      aria-label="Duración de ráfaga"
                    >
                      {[45, 60, 90].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          className={`qs-pill-btn ${config.blitzSeconds === sec ? 'is-active' : ''}`}
                          onClick={() =>
                            onConfigChange({ ...config, blitzSeconds: sec })
                          }
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {config.mode === 'solo' && (
                  <>
                    <div className="qs-option-group">
                      <span className="qs-option-label">Personajes a adivinar</span>
                      <div
                        className="qs-pill-group"
                        role="group"
                        aria-label="Cantidad de personajes"
                      >
                        {[3, 5, 8, 10].map((count) => (
                          <button
                            key={count}
                            type="button"
                            className={`qs-pill-btn ${config.soloCount === count ? 'is-active' : ''}`}
                            onClick={() =>
                              onConfigChange({ ...config, soloCount: count })
                            }
                          >
                            {count} tarjetas
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="qs-option-group">
                      <span className="qs-option-label">Forma de responder</span>
                      <div
                        className="qs-pill-group"
                        role="group"
                        aria-label="Forma de responder"
                      >
                        {[
                          { value: 'text', label: 'Escribir nombre' },
                          { value: 'choices', label: '4 opciones' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`qs-pill-btn ${config.soloAnswerMode === opt.value ? 'is-active' : ''}`}
                            onClick={() =>
                              onConfigChange({ ...config, soloAnswerMode: opt.value })
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="qs-option-group">
                      <span className="qs-option-label">Categoría en pantalla</span>
                      <div
                        className="qs-pill-group"
                        role="group"
                        aria-label="Visibilidad de categoría"
                      >
                        {[
                          { value: false, label: 'Visible' },
                          { value: true, label: 'Oculta · Misterio (+20 pts)' },
                        ].map((opt) => (
                          <button
                            key={String(opt.value)}
                            type="button"
                            className={`qs-pill-btn ${config.soloHideCategory === opt.value ? 'is-active' : ''}`}
                            onClick={() =>
                              onConfigChange({ ...config, soloHideCategory: opt.value })
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </CardBody>
          </Card>

          {needsCategories && (
            <Card>
              <CardHeader>
                <div className="qs-section-head">
                  <div>
                    <CardTitle>Categorías del mazo</CardTitle>
                    <CardSubtitle>
                      Elegí al menos 1 categoría ·{' '}
                      <strong className="mono-num">{activeCharactersCount}</strong>{' '}
                      personajes disponibles en el mazo.
                    </CardSubtitle>
                  </div>
                  <Badge variant="gold">
                    {config.categoryIds.length}/{CHARACTER_CATEGORIES.length}
                  </Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="qs-category-chips">
                  {CHARACTER_CATEGORIES.map((category) => {
                    const active = config.categoryIds.includes(category.id);
                    return (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={active}
                        className={`qs-cat-chip ${active ? 'is-active' : ''}`}
                        onClick={() => handleToggleCategory(category.id)}
                      >
                        {active && <Check size={14} aria-hidden="true" />}
                        <span>
                          {category.label} ({categoryCounts[category.id] || 0})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!canStart}
            onClick={onStartGame}
          >
            <Play size={20} />
            <span>Comenzar partida</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
