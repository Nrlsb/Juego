import { Check, Clapperboard, Film, Play, Plus, Trash2, Zap } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { MOVIE_CATEGORIES, MOVIES } from '../data/movies';
import { filterMoviesByConfig } from '../engine/movieEngine';

const MODES = [
  {
    id: 'clues',
    title: 'Cine Pistas',
    desc: 'Arrancás con emojis y podés destrabar hasta 5 pistas progresivas. Escribí el título o elegí entre 4 opciones.',
    playersHint: '1 a 8 jugadores',
    icon: Film,
  },
  {
    id: 'blitz',
    title: 'Ráfaga de Emojis',
    desc: 'Contrarreloj con 4 opciones rápidas. Sumá puntos extra manteniendo rachas de aciertos seguidos.',
    playersHint: '1 a 8 jugadores',
    icon: Zap,
  },
  {
    id: 'mimica',
    title: 'Mímica en Grupo',
    desc: 'Pantalla de privacidad para ver la película secreta y actuarla o describirla sin decir el título.',
    playersHint: '2 a 8 jugadores',
    icon: Clapperboard,
  },
];

export function SetupScreen({
  players,
  onPlayersChange,
  config,
  onConfigChange,
  onStartGame,
}) {
  const minPlayers = config.mode === 'mimica' ? 2 : 1;
  const isSolo = players.length === 1;
  const matchingCount = filterMoviesByConfig(MOVIES, config).length;
  const canStart =
    players.length >= minPlayers && config.categoryIds.length >= 1;

  const handleSelectMode = (modeId) => {
    if (modeId === 'mimica' && players.length < 2) {
      onPlayersChange([
        ...players,
        {
          id: `ap_p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: 'Jugador 2',
        },
      ]);
    }
    onConfigChange({ ...config, mode: modeId });
  };

  const handleAddPlayer = () => {
    if (players.length >= 8) return;
    onPlayersChange([
      ...players,
      {
        id: `ap_p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Jugador ${players.length + 1}`,
      },
    ]);
  };

  const handleUpdatePlayerName = (id, name) => {
    onPlayersChange(players.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const handleRemovePlayer = (id) => {
    if (players.length <= minPlayers) return;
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
    <div className="ap-setup-wrap">
      <Card>
        <CardHeader>
          <CardTitle>Elegí cómo jugar</CardTitle>
          <CardSubtitle>
            Tres modos cinematográficos para jugar solo o en ronda con amigos.
          </CardSubtitle>
        </CardHeader>
        <CardBody>
          <div className="ap-modes-grid" role="radiogroup" aria-label="Modo de juego">
            {MODES.map((mode) => {
              const Icon = mode.icon;
              const selected = config.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`ap-mode-card ${selected ? 'is-selected' : ''}`}
                  onClick={() => handleSelectMode(mode.id)}
                >
                  <div className="ap-mode-card__top">
                    <span className="ap-mode-card__icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <Badge variant={selected ? 'gold' : 'default'}>
                      {mode.playersHint}
                    </Badge>
                  </div>
                  <h3 className="ap-mode-card__title">{mode.title}</h3>
                  <p className="ap-mode-card__desc">{mode.desc}</p>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <div className="ap-setup-grid">
        <Card>
          <CardHeader>
            <div className="ap-section-head">
              <div>
                <CardTitle>Jugadores en la mesa</CardTitle>
                <CardSubtitle>
                  {config.mode === 'mimica'
                    ? 'Mímica requiere entre 2 y 8 participantes.'
                    : 'Jugá solo o sumá hasta 8 amigos en Pasa y juega.'}
                </CardSubtitle>
              </div>
              <Badge variant="felt">{players.length}/8</Badge>
            </div>
          </CardHeader>
          <CardBody>
            <ul className="ap-player-list" role="list">
              {players.map((player, index) => (
                <li key={player.id} className="ap-player-row">
                  <span className="ap-player-num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <label className="sr-only" htmlFor={`ap-player-${player.id}`}>
                    Nombre del jugador {index + 1}
                  </label>
                  <input
                    id={`ap-player-${player.id}`}
                    type="text"
                    maxLength={20}
                    className="ap-input"
                    value={player.name}
                    placeholder={`Jugador ${index + 1}`}
                    onChange={(e) =>
                      handleUpdatePlayerName(player.id, e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="ap-icon-remove"
                    disabled={players.length <= minPlayers}
                    onClick={() => handleRemovePlayer(player.id)}
                    aria-label={`Quitar a ${player.name || `Jugador ${index + 1}`}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ul>

            <div className="ap-add-row">
              <Button
                variant="secondary"
                size="sm"
                disabled={players.length >= 8}
                onClick={handleAddPlayer}
              >
                <Plus size={16} />
                <span>Sumar jugador</span>
              </Button>
              {isSolo && config.mode !== 'mimica' && (
                <Badge variant="gold">Modo solitario activo</Badge>
              )}
            </div>
          </CardBody>
        </Card>

        <div className="ap-setup-side">
          <Card>
            <CardHeader>
              <CardTitle>Opciones de la partida</CardTitle>
              <CardSubtitle>Personalizá dificultad, rondas y tiempos.</CardSubtitle>
            </CardHeader>
            <CardBody>
              <div className="ap-options-stack">
                {config.mode === 'clues' && (
                  <>
                    <div className="ap-option-group">
                      <span className="ap-option-label">Cómo responder</span>
                      <div
                        className="ap-pill-group"
                        role="group"
                        aria-label="Tipo de respuesta"
                      >
                        {[
                          { value: 'text', label: 'Escribir título' },
                          { value: 'choices', label: '4 Opciones' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            className={`ap-pill-btn ${
                              config.answerMode === opt.value ? 'is-active' : ''
                            }`}
                            onClick={() =>
                              onConfigChange({ ...config, answerMode: opt.value })
                            }
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {isSolo ? (
                      <div className="ap-option-group">
                        <span className="ap-option-label">Títulos a adivinar</span>
                        <div
                          className="ap-pill-group"
                          role="group"
                          aria-label="Cantidad de títulos"
                        >
                          {[3, 5, 8].map((count) => (
                            <button
                              key={count}
                              type="button"
                              className={`ap-pill-btn ${
                                config.soloCount === count ? 'is-active' : ''
                              }`}
                              onClick={() =>
                                onConfigChange({ ...config, soloCount: count })
                              }
                            >
                              {count} títulos
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="ap-option-group">
                        <span className="ap-option-label">Vueltas por jugador</span>
                        <div
                          className="ap-pill-group"
                          role="group"
                          aria-label="Vueltas por jugador"
                        >
                          {[1, 2, 3].map((rounds) => (
                            <button
                              key={rounds}
                              type="button"
                              className={`ap-pill-btn ${
                                config.roundsPerPlayer === rounds ? 'is-active' : ''
                              }`}
                              onClick={() =>
                                onConfigChange({
                                  ...config,
                                  roundsPerPlayer: rounds,
                                })
                              }
                            >
                              {rounds} {rounds === 1 ? 'vuelta' : 'vueltas'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {config.mode === 'blitz' && (
                  <>
                    <div className="ap-option-group">
                      <span className="ap-option-label">Duración de cada ráfaga</span>
                      <div
                        className="ap-pill-group"
                        role="group"
                        aria-label="Duración de ráfaga"
                      >
                        {[45, 60, 90].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            className={`ap-pill-btn ${
                              config.blitzSeconds === sec ? 'is-active' : ''
                            }`}
                            onClick={() =>
                              onConfigChange({ ...config, blitzSeconds: sec })
                            }
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>

                    {!isSolo && (
                      <div className="ap-option-group">
                        <span className="ap-option-label">Vueltas por jugador</span>
                        <div
                          className="ap-pill-group"
                          role="group"
                          aria-label="Vueltas por jugador"
                        >
                          {[1, 2].map((rounds) => (
                            <button
                              key={rounds}
                              type="button"
                              className={`ap-pill-btn ${
                                config.roundsPerPlayer === rounds ? 'is-active' : ''
                              }`}
                              onClick={() =>
                                onConfigChange({
                                  ...config,
                                  roundsPerPlayer: rounds,
                                })
                              }
                            >
                              {rounds} {rounds === 1 ? 'vuelta' : 'vueltas'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {config.mode === 'mimica' && (
                  <>
                    <div className="ap-option-group">
                      <span className="ap-option-label">Tiempo para actuar</span>
                      <div
                        className="ap-pill-group"
                        role="group"
                        aria-label="Tiempo para actuar"
                      >
                        {[60, 90].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            className={`ap-pill-btn ${
                              config.mimicaSeconds === sec ? 'is-active' : ''
                            }`}
                            onClick={() =>
                              onConfigChange({ ...config, mimicaSeconds: sec })
                            }
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="ap-option-group">
                      <span className="ap-option-label">Vueltas por jugador</span>
                      <div
                        className="ap-pill-group"
                        role="group"
                        aria-label="Vueltas por jugador"
                      >
                        {[1, 2].map((rounds) => (
                          <button
                            key={rounds}
                            type="button"
                            className={`ap-pill-btn ${
                              config.roundsPerPlayer === rounds ? 'is-active' : ''
                            }`}
                            onClick={() =>
                              onConfigChange({
                                ...config,
                                roundsPerPlayer: rounds,
                              })
                            }
                          >
                            {rounds} {rounds === 1 ? 'vuelta' : 'vueltas'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <div className="ap-option-group">
                  <span className="ap-option-label">Contenido</span>
                  <div
                    className="ap-pill-group"
                    role="group"
                    aria-label="Contenido del catálogo"
                  >
                    {[
                      { value: 'all', label: 'Películas y Series' },
                      { value: 'movie', label: 'Solo Películas' },
                      { value: 'series', label: 'Solo Series' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`ap-pill-btn ${
                          (config.mediaType || 'all') === opt.value
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() =>
                          onConfigChange({ ...config, mediaType: opt.value })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="ap-option-group">
                  <span className="ap-option-label">Época del catálogo</span>
                  <div
                    className="ap-pill-group"
                    role="group"
                    aria-label="Época del catálogo"
                  >
                    {[
                      { value: 'all', label: 'Todas' },
                      { value: 'recent', label: 'Actuales (2020+)' },
                      { value: 'classic', label: 'Clásicas' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`ap-pill-btn ${
                          (config.era || 'all') === opt.value ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          onConfigChange({ ...config, era: opt.value })
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="ap-section-head">
                <div>
                  <CardTitle>Géneros del mazo</CardTitle>
                  <CardSubtitle>
                    Elegí al menos 1 categoría ({matchingCount} títulos en juego).
                  </CardSubtitle>
                </div>
                <Badge variant="gold">
                  {config.categoryIds.length}/{MOVIE_CATEGORIES.length}
                </Badge>
              </div>
            </CardHeader>
            <CardBody>
              <div className="ap-category-chips">
                {MOVIE_CATEGORIES.map((category) => {
                  const active = config.categoryIds.includes(category.id);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={active}
                      className={`ap-cat-chip ${active ? 'is-active' : ''}`}
                      onClick={() => handleToggleCategory(category.id)}
                    >
                      {active && <Check size={14} aria-hidden="true" />}
                      <span>{category.label}</span>
                    </button>
                  );
                })}
              </div>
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
            <span>Comenzar función</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
