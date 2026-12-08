import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Eye,
  Film,
  Home,
  Lightbulb,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  Timer,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import '../../games/adivina-pelicula/AdivinaPeliculaGame.css';

export function OnlineAdivinaPelicula({
  gameState,
  myPlayerId,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [guessText, setGuessText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const tickedHintAtRef = useRef(null);

  useEffect(() => {
    setGuessText('');
  }, [gameState.roundNumber, gameState.roundPhase]);

  useEffect(() => {
    if (!gameState.nextHintAt || gameState.roundPhase !== 'guessing') {
      setSecondsLeft(0);
      tickedHintAtRef.current = null;
      return undefined;
    }

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil((gameState.nextHintAt - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
      if (remaining === 0 && tickedHintAtRef.current !== gameState.nextHintAt) {
        tickedHintAtRef.current = gameState.nextHintAt;
        onAction('tick');
      }
    };

    updateCountdown();
    const id = window.setInterval(updateCountdown, 300);
    return () => window.clearInterval(id);
  }, [gameState.nextHintAt, gameState.roundPhase, onAction]);

  if (gameState.phase === 'finished') {
    const standings = [...(gameState.playersStatus || [])].sort(
      (a, b) => b.totalPoints - a.totalPoints
    );
    const topScore = standings[0]?.totalPoints ?? 0;
    const winners = standings.filter((p) => p.totalPoints === topScore);

    return (
      <div className="ap-scoreboard-wrap">
        <Card variant="felt" className="ap-podium-hero">
          <div className="ap-podium-hero__content">
            <div className="ap-podium-trophy" aria-hidden="true">
              <Trophy size={34} />
            </div>
            <Badge variant="gold">Función online finalizada</Badge>
            <h2 className="ap-podium-title">
              {winners.length > 1
                ? `¡Empate: ${winners.map((w) => w.name).join(' y ')}!`
                : `¡Ganó ${winners[0]?.name}!`}
            </h2>
            <p className="ap-podium-sub">
              Puntaje máximo:{' '}
              <strong className="mono-num">{topScore} puntos</strong>
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Posiciones y cartelera</CardTitle>
            <CardSubtitle>
              Resultados finales de las {gameState.totalRounds} películas.
            </CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="ap-table-scroll">
              <table className="ap-standings-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Jugador</th>
                    <th scope="col" className="is-num">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((p, idx) => (
                    <tr key={p.id} className={idx === 0 ? 'is-leader' : ''}>
                      <td>
                        <span className={`ap-rank-pill rank-${idx + 1}`}>
                          {idx === 0 && <Award size={14} aria-hidden="true" />}
                          <span>{idx + 1}°</span>
                        </span>
                      </td>
                      <td className="ap-standings-name">
                        {p.name}
                        {p.id === myPlayerId ? ' (Vos)' : ''}
                      </td>
                      <td className="is-num mono-num ap-standings-total">
                        {p.totalPoints} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {gameState.history?.length > 0 && (
              <ul className="ap-history-list" style={{ marginTop: '1.25rem' }} role="list">
                {gameState.history.map((item) => (
                  <li key={item.roundNumber} className="ap-history-item">
                    <div>
                      <span aria-hidden="true">{item.emojis} </span>
                      <strong>{item.movieTitle}</strong>{' '}
                      <span className="ap-history-meta">({item.movieYear})</span>
                    </div>
                    <Badge variant={item.winners?.length > 0 ? 'success' : 'default'}>
                      {item.winners?.length > 0
                        ? `Acertaron: ${item.winners.map((w) => w.name).join(', ')}`
                        : 'Nadie acertó'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}

            <div className="ap-scoreboard-actions">
              {isHost ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onAction('rematch')}
                  >
                    <RotateCcw size={18} />
                    <span>Jugar revancha</span>
                  </Button>
                  <Button variant="secondary" size="md" onClick={onReturnLobby}>
                    <Home size={17} />
                    <span>Volver al lobby</span>
                  </Button>
                </>
              ) : (
                <Badge variant="gold">
                  Esperando al anfitrión para revancha o volver al lobby...
                </Badge>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const isSeries =
    (gameState.revealedMovie?.mediaType || gameState.mediaType) === 'series';
  const myState = gameState.myRoundState || {
    attemptsLeft: 0,
    done: false,
    guessed: false,
    roundPoints: 0,
    feedback: '',
    pickedChoiceId: null,
  };
  const possibleBasePoints = Math.max(20, 120 - gameState.hintsRevealed * 20);
  const hintLevels = [1, 2, 3, 4, 5];

  const handleTextSubmit = (event) => {
    event.preventDefault();
    if (!guessText.trim() || myState.done) return;
    onAction('submit_guess', { guess: guessText.trim() });
    setGuessText('');
  };

  return (
    <div className="ap-stage-wrap">
      <div className="ap-online-players">
        {gameState.playersStatus.map((p) => (
          <div
            key={p.id}
            className={`ap-online-player-chip ${
              p.guessed ? 'is-guessed' : p.done ? 'is-failed' : ''
            }`}
          >
            <div>
              <div className="ap-online-player-name">
                {p.name}
                {p.id === myPlayerId ? ' (Vos)' : ''}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Total: <strong className="mono-num">{p.totalPoints} pts</strong>
              </div>
            </div>
            <Badge
              variant={p.guessed ? 'success' : p.done ? 'danger' : 'gold'}
            >
              {p.guessed
                ? `+${p.roundPoints}`
                : p.done
                  ? 'Sin puntos'
                  : 'Pensando...'}
            </Badge>
          </div>
        ))}
      </div>

      {gameState.roundPhase === 'reveal' && gameState.revealedMovie ? (
        <Card className="ap-ticket-card">
          <div className="ap-ticket-head">
            <Badge variant="gold">
              Título {gameState.roundNumber} de {gameState.totalRounds}
            </Badge>
            <Badge variant={myState.guessed ? 'success' : 'default'}>
              {myState.guessed ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>Sumaste +{myState.roundPoints} pts</span>
                </>
              ) : (
                <span>Ronda cerrada</span>
              )}
            </Badge>
          </div>

          <div className="ap-ticket-emojis" aria-hidden="true">
            {gameState.revealedMovie.emojis}
          </div>

          <div>
            <p className="ap-option-label">
              {isSeries ? 'La serie secreta era:' : 'La película secreta era:'}
            </p>
            <h2 className="ap-ticket-title">{gameState.revealedMovie.title}</h2>
          </div>

          <div className="ap-ticket-meta">
            <span>{gameState.revealedMovie.year}</span>
            <span>·</span>
            <span>{gameState.revealedMovie.genre}</span>
            <span>·</span>
            <span>
              {isSeries
                ? `Creada por ${gameState.revealedMovie.director}`
                : `Dir. ${gameState.revealedMovie.director}`}
            </span>
          </div>

          <p>{gameState.revealedMovie.synopsis}</p>

          {gameState.revealedMovie.trivia && (
            <div className="ap-trivia-box">
              <strong>
                <Sparkles size={14} aria-hidden="true" /> Dato curioso:{' '}
              </strong>
              <span>{gameState.revealedMovie.trivia}</span>
            </div>
          )}

          {isHost ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => onAction('next_round')}
            >
              <span>
                {gameState.roundNumber < gameState.totalRounds
                  ? 'Siguiente título'
                  : 'Ver podio final'}
              </span>
              <ArrowRight size={19} />
            </Button>
          ) : (
            <Badge variant="gold">
              Esperando al anfitrión para continuar...
            </Badge>
          )}
        </Card>
      ) : (
        <>
          <Card variant="felt" className="ap-marquee">
            <div className="ap-marquee__frame">
              <div className="ap-marquee__meta">
                <Badge variant="gold">
                  {isSeries ? (
                    <Tv size={13} aria-hidden="true" />
                  ) : (
                    <Film size={13} aria-hidden="true" />
                  )}
                  <span>
                    Ronda {gameState.roundNumber} de {gameState.totalRounds}
                  </span>
                </Badge>
                <Badge variant={isSeries ? 'gold' : 'default'}>
                  {isSeries ? 'Serie' : 'Película'}
                </Badge>
                <Badge variant="default">{gameState.categoryLabel}</Badge>
                <Badge variant="success">Base actual: {possibleBasePoints} pts</Badge>
                {gameState.nextHintAt && (
                  <Badge variant={secondsLeft <= 4 ? 'danger' : 'gold'}>
                    <Timer size={13} aria-hidden="true" />
                    <span className="mono-num">
                      {gameState.hintsRevealed < 5
                        ? `Próx. pista en ${secondsLeft}s`
                        : `Cierra en ${secondsLeft}s`}
                    </span>
                  </Badge>
                )}
              </div>

              <div className="ap-emoji-stage">{gameState.emojis}</div>

              <div className="ap-hint-progress">
                {hintLevels.map((step) => (
                  <span
                    key={step}
                    className={`ap-hint-pip ${
                      step <= gameState.hintsRevealed ? 'is-active' : ''
                    }`}
                  />
                ))}
              </div>

              <p className="ap-marquee__caption">
                ¡Todos juegan a la vez! Cuanto antes adivines, más puntos sumás (+20 pts
                al primero, +10 pts al segundo).
              </p>
            </div>
          </Card>

          {isHost && (
            <div className="ap-host-bar">
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                Controles de anfitrión
              </span>
              <div className="ap-host-bar__actions">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={gameState.hintsRevealed >= 5}
                  onClick={() => onAction('unlock_hint')}
                >
                  <Lightbulb size={15} />
                  <span>Destrabar pista ahora</span>
                </Button>
                <Button
                  variant="felt"
                  size="sm"
                  onClick={() => onAction('force_reveal')}
                >
                  <Eye size={15} />
                  <span>Revelar título</span>
                </Button>
              </div>
            </div>
          )}

          <div className="ap-play-grid">
            <Card>
              <CardHeader>
                <CardTitle>Pistas en cartelera</CardTitle>
                <CardSubtitle>
                  {gameState.hintsRevealed} de 5 reveladas automáticamente.
                </CardSubtitle>
              </CardHeader>
              <CardBody>
                <div className="ap-hints-stack">
                  {hintLevels.map((level) => {
                    const hint = gameState.unlockedHints?.find(
                      (h) => h.level === level
                    );
                    return (
                      <div
                        key={level}
                        className={`ap-hint-row ${hint ? '' : 'is-locked'}`}
                      >
                        <span className="ap-hint-level" aria-hidden="true">
                          {hint ? level : <Lock size={13} />}
                        </span>
                        <div>
                          <span className="ap-hint-label">
                            {hint ? `Pista ${level} · ${hint.label}` : `Pista ${level}`}
                          </span>
                          {hint ? (
                            <p
                              className={
                                level === 5 ? 'ap-masked-title' : 'ap-hint-text'
                              }
                            >
                              {hint.text}
                            </p>
                          ) : (
                            <p className="ap-hint-text">Se destraba pronto...</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <div className="ap-section-head">
                  <div>
                    <CardTitle>Tu respuesta</CardTitle>
                    <CardSubtitle>
                      {myState.done
                        ? 'Ya cerraste tu jugada en esta ronda.'
                        : gameState.answerMode === 'choices'
                          ? 'Tenés 1 intento entre estas 4 opciones.'
                          : 'Escribí el título en español o inglés.'}
                    </CardSubtitle>
                  </div>
                  {!myState.done && gameState.answerMode === 'text' && (
                    <Badge variant={myState.attemptsLeft === 1 ? 'danger' : 'gold'}>
                      {myState.attemptsLeft}{' '}
                      {myState.attemptsLeft === 1 ? 'intento' : 'intentos'}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardBody>
                {myState.feedback && (
                  <div
                    className="online-panel__error"
                    style={{
                      marginBottom: '0.9rem',
                      backgroundColor: myState.guessed
                        ? 'var(--state-success-soft)'
                        : 'var(--state-danger-soft)',
                      borderColor: myState.guessed
                        ? 'var(--state-success)'
                        : 'var(--state-danger)',
                      color: myState.guessed
                        ? 'var(--state-success)'
                        : 'var(--state-danger)',
                    }}
                  >
                    {myState.feedback}
                  </div>
                )}

                {myState.done ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {gameState.revealedMovie && (
                      <div className="ap-trivia-box">
                        <strong>Película: </strong>
                        <span>{gameState.revealedMovie.title}</span>
                      </div>
                    )}
                    <Badge variant="gold">
                      Esperando a que el resto termine o se revele la película...
                    </Badge>
                  </div>
                ) : gameState.answerMode === 'choices' ? (
                  <div className="ap-choices-grid">
                    {gameState.choices.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className="ap-choice-btn"
                        onClick={() =>
                          onAction('submit_guess', { movieId: option.id })
                        }
                      >
                        <span className="ap-choice-btn__title">{option.title}</span>
                        <span className="ap-choice-btn__year">{option.year}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <form className="ap-guess-form" onSubmit={handleTextSubmit}>
                    <label htmlFor="online-ap-guess" className="sr-only">
                      Título de la película
                    </label>
                    <input
                      id="online-ap-guess"
                      type="text"
                      autoComplete="off"
                      className="ap-input ap-input--lg"
                      value={guessText}
                      placeholder="Escribí el título..."
                      onChange={(e) => setGuessText(e.target.value)}
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={!guessText.trim()}
                    >
                      <Send size={17} />
                      <span>Enviar respuesta</span>
                    </Button>
                  </form>
                )}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
