import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Film,
  HelpCircle,
  Lightbulb,
  Lock,
  Send,
  Sparkles,
  Tv,
  XCircle,
} from 'lucide-react';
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
import {
  buildMovieHints,
  buildMultipleChoiceOptions,
  calculateMoviePoints,
  getMediaType,
  isCorrectMovieGuess,
} from '../engine/movieEngine';
import { playBasta, playReveal, playTick } from '../../../lib/sound';

const MAX_TEXT_ATTEMPTS = 3;

export function CluesTurnScreen({
  player,
  isMultiplayer,
  turnNumber,
  totalTurns,
  movie,
  answerMode,
  onTurnComplete,
}) {
  const [hintsRevealed, setHintsRevealed] = useState(1);
  const [guessText, setGuessText] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_TEXT_ATTEMPTS);
  const [feedback, setFeedback] = useState('');
  const [selectedChoiceId, setSelectedChoiceId] = useState(null);
  const [resolved, setResolved] = useState(null);

  const isSeries = getMediaType(movie) === 'series';
  const categoryLabel =
    MOVIE_CATEGORIES.find((c) => c.id === movie.category)?.label || 'Cine';
  const allHints = useMemo(() => buildMovieHints(movie), [movie]);
  const choices = useMemo(
    () =>
      answerMode === 'choices'
        ? buildMultipleChoiceOptions(movie, MOVIES, 4)
        : [],
    [answerMode, movie]
  );

  const possiblePoints = calculateMoviePoints({
    guessed: true,
    hintsRevealed,
  });

  const handleUnlockHint = () => {
    if (resolved || hintsRevealed >= allHints.length) return;
    playTick();
    setHintsRevealed((prev) => Math.min(allHints.length, prev + 1));
  };

  const handleTextSubmit = (event) => {
    event.preventDefault();
    if (resolved || !guessText.trim()) return;

    if (isCorrectMovieGuess(guessText, movie)) {
      playReveal();
      setResolved({
        guessed: true,
        points: possiblePoints,
      });
      return;
    }

    const nextAttempts = attemptsLeft - 1;
    setAttemptsLeft(nextAttempts);
    setGuessText('');

    if (nextAttempts <= 0) {
      playBasta();
      setResolved({
        guessed: false,
        points: 0,
      });
    } else {
      playTick();
      setFeedback(
        `No era "${guessText.trim()}". Te ${
          nextAttempts === 1 ? 'queda 1 intento' : `quedan ${nextAttempts} intentos`
        }.`
      );
    }
  };

  const handleChoicePick = (option) => {
    if (resolved) return;
    setSelectedChoiceId(option.id);
    if (option.id === movie.id) {
      playReveal();
      setResolved({
        guessed: true,
        points: possiblePoints,
      });
    } else {
      playBasta();
      setResolved({
        guessed: false,
        points: 0,
      });
    }
  };

  const handleGiveUp = () => {
    if (resolved) return;
    playBasta();
    setResolved({
      guessed: false,
      points: 0,
    });
  };

  if (resolved) {
    return (
      <div className="ap-center-stage">
        <Card className="ap-ticket-card">
          <div className="ap-ticket-head">
            <Badge variant={resolved.guessed ? 'success' : 'danger'}>
              {resolved.guessed ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>{isSeries ? '¡Serie adivinada!' : '¡Película adivinada!'}</span>
                </>
              ) : (
                <>
                  <XCircle size={14} aria-hidden="true" />
                  <span>Sin acierto</span>
                </>
              )}
            </Badge>
            <Badge variant="gold">+{resolved.points} pts</Badge>
          </div>

          <div className="ap-ticket-emojis" aria-hidden="true">
            {movie.emojis}
          </div>

          <div>
            <p className="ap-option-label">
              {isMultiplayer
                ? `Turno de ${player.name} · ${isSeries ? 'La serie era:' : 'La película era:'}`
                : isSeries
                  ? 'La serie era:'
                  : 'La película era:'}
            </p>
            <h2 className="ap-ticket-title">{movie.title}</h2>
          </div>

          <div className="ap-ticket-meta">
            <span>{movie.year}</span>
            <span>·</span>
            <span>{movie.genre}</span>
            <span>·</span>
            <span>{isSeries ? `Creada por ${movie.director}` : `Dir. ${movie.director}`}</span>
          </div>

          <p>{movie.synopsis}</p>

          {movie.trivia && (
            <div className="ap-trivia-box">
              <strong>
                <Sparkles size={14} aria-hidden="true" /> Dato curioso:{' '}
              </strong>
              <span>{movie.trivia}</span>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onTurnComplete({
                playerId: player.id,
                playerName: player.name,
                movieId: movie.id,
                movieTitle: movie.title,
                movieYear: movie.year,
                emojis: movie.emojis,
                categoryLabel,
                guessed: resolved.guessed,
                points: resolved.points,
              })
            }
          >
            <span>
              {turnNumber < totalTurns ? 'Siguiente título' : 'Ver podio final'}
            </span>
            <ArrowRight size={19} />
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="ap-stage-wrap">
      <Card variant="felt" className="ap-marquee">
        <div className="ap-marquee__frame">
          <div className="ap-marquee__meta">
            <Badge variant="gold">
              {isSeries ? <Tv size={13} aria-hidden="true" /> : <Film size={13} aria-hidden="true" />}
              <span>
                Título {turnNumber} de {totalTurns}
              </span>
            </Badge>
            <Badge variant={isSeries ? 'gold' : 'default'}>
              {isSeries ? 'Serie' : 'Película'}
            </Badge>
            {isMultiplayer && <Badge variant="default">Turno de {player.name}</Badge>}
            <Badge variant="default">{categoryLabel}</Badge>
            <Badge variant="success">En juego: {possiblePoints} pts</Badge>
          </div>

          <div className="ap-emoji-stage" aria-label={`Emojis pista: ${movie.emojis}`}>
            {movie.emojis}
          </div>

          <div
            className="ap-hint-progress"
            aria-label={`${hintsRevealed} de 5 pistas visibles`}
          >
            {[1, 2, 3, 4, 5].map((step) => (
              <span
                key={step}
                className={`ap-hint-pip ${step <= hintsRevealed ? 'is-active' : ''}`}
              />
            ))}
          </div>

          <p className="ap-marquee__caption">
            Descifrá los emojis o destrabá más pistas. Cada pista adicional descuenta
            20 puntos del premio máximo.
          </p>
        </div>
      </Card>

      <div className="ap-play-grid">
        <Card>
          <CardHeader>
            <div className="ap-section-head">
              <div>
                <CardTitle>Pistas progresivas</CardTitle>
                <CardSubtitle>
                  {hintsRevealed} de {allHints.length} reveladas
                </CardSubtitle>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={hintsRevealed >= allHints.length}
                onClick={handleUnlockHint}
              >
                <Lightbulb size={15} />
                <span>
                  {hintsRevealed >= allHints.length
                    ? 'Todas reveladas'
                    : 'Pedir pista (-20 pts)'}
                </span>
              </Button>
            </div>
          </CardHeader>
          <CardBody>
            <div className="ap-hints-stack">
              {allHints.map((hint) => {
                const isUnlocked = hint.level <= hintsRevealed;
                return (
                  <div
                    key={hint.level}
                    className={`ap-hint-row ${isUnlocked ? '' : 'is-locked'}`}
                  >
                    <span className="ap-hint-level" aria-hidden="true">
                      {isUnlocked ? hint.level : <Lock size={13} />}
                    </span>
                    <div>
                      <span className="ap-hint-label">
                        Pista {hint.level} · {hint.label}
                      </span>
                      {isUnlocked ? (
                        <p
                          className={
                            hint.level === 5 ? 'ap-masked-title' : 'ap-hint-text'
                          }
                        >
                          {hint.text}
                        </p>
                      ) : (
                        <p className="ap-hint-text">Pista oculta</p>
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
                <CardTitle>
                  {answerMode === 'choices'
                    ? 'Elegí la película'
                    : 'Arriesgar título'}
                </CardTitle>
                <CardSubtitle>
                  {answerMode === 'choices'
                    ? 'Tenés un único intento entre estas 4 opciones.'
                    : 'Acepta títulos en español o inglés, sin tildes ni mayúsculas.'}
                </CardSubtitle>
              </div>
              {answerMode === 'text' && (
                <Badge variant={attemptsLeft === 1 ? 'danger' : 'gold'}>
                  {attemptsLeft} {attemptsLeft === 1 ? 'intento' : 'intentos'}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardBody>
            {answerMode === 'choices' ? (
              <div className="ap-guess-form">
                <div className="ap-choices-grid">
                  {choices.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`ap-choice-btn ${
                        selectedChoiceId === option.id ? 'is-wrong' : ''
                      }`}
                      onClick={() => handleChoicePick(option)}
                    >
                      <span className="ap-choice-btn__title">{option.title}</span>
                      <span className="ap-choice-btn__year">{option.year}</span>
                    </button>
                  ))}
                </div>
                <div className="ap-guess-actions">
                  <Button type="button" variant="ghost" onClick={handleGiveUp}>
                    <HelpCircle size={16} />
                    <span>Me rindo</span>
                  </Button>
                </div>
              </div>
            ) : (
              <form className="ap-guess-form" onSubmit={handleTextSubmit}>
                <label htmlFor="ap-guess-input" className="sr-only">
                  Escribí el título de la película
                </label>
                <input
                  id="ap-guess-input"
                  type="text"
                  autoComplete="off"
                  className="ap-input ap-input--lg"
                  value={guessText}
                  placeholder="Ej: Volver al futuro, Breaking Bad..."
                  onChange={(e) => setGuessText(e.target.value)}
                />
                {feedback && (
                  <p className="ap-guess-feedback" role="alert">
                    {feedback}
                  </p>
                )}
                <div className="ap-guess-actions">
                  <Button type="button" variant="ghost" onClick={handleGiveUp}>
                    Me rindo
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!guessText.trim()}
                  >
                    <Send size={17} />
                    <span>Adivinar</span>
                  </Button>
                </div>
              </form>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
