import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Film,
  Flame,
  Play,
  SkipForward,
  Timer,
  Tv,
  X,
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
import { MOVIES } from '../data/movies';
import { buildMultipleChoiceOptions, getMediaType } from '../engine/movieEngine';
import { playBasta, playCountdownBeep, playReveal, playTick } from '../../../lib/sound';

export function BlitzTurnScreen({
  player,
  isMultiplayer,
  turnNumber,
  totalTurns,
  movies,
  blitzSeconds,
  onTurnComplete,
}) {
  const [stage, setStage] = useState('ready');
  const [secondsLeft, setSecondsLeft] = useState(blitzSeconds);
  const [cursor, setCursor] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [played, setPlayed] = useState([]);
  const finishedRef = useRef(false);

  const currentMovie = movies[cursor % movies.length];

  const options = useMemo(
    () => buildMultipleChoiceOptions(currentMovie, MOVIES, 4),
    [currentMovie]
  );

  useEffect(() => {
    if (stage !== 'active') return undefined;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'active') return;
    if (secondsLeft <= 0) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        playBasta();
        setStage('summary');
      }
      return;
    }
    if (secondsLeft <= 10) {
      playCountdownBeep(secondsLeft <= 3);
    }
  }, [secondsLeft, stage]);

  const advanceMovie = ({ guessed, pointsEarned }) => {
    setPlayed((prev) => [
      ...prev,
      {
        movieId: currentMovie.id,
        movieTitle: currentMovie.title,
        movieYear: currentMovie.year,
        emojis: currentMovie.emojis,
        guessed,
        points: pointsEarned,
      },
    ]);
    setCursor((prev) => prev + 1);
  };

  const handlePickOption = (option) => {
    if (
      stage !== 'active' ||
      secondsLeft <= 0 ||
      finishedRef.current ||
      !currentMovie
    ) {
      return;
    }

    if (option.id === currentMovie.id) {
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 3 ? 5 : 0;
      const pointsEarned = 10 + bonus;
      playReveal();
      setStreak(nextStreak);
      setMaxStreak((prev) => Math.max(prev, nextStreak));
      setScore((prev) => prev + pointsEarned);
      advanceMovie({ guessed: true, pointsEarned });
    } else {
      playTick();
      setStreak(0);
      advanceMovie({ guessed: false, pointsEarned: 0 });
    }
  };

  const handleSkip = () => {
    if (
      stage !== 'active' ||
      secondsLeft <= 0 ||
      finishedRef.current ||
      !currentMovie
    ) {
      return;
    }
    playTick();
    setStreak(0);
    advanceMovie({ guessed: false, pointsEarned: 0 });
  };

  const handleStartBlitz = () => {
    finishedRef.current = false;
    setSecondsLeft(blitzSeconds);
    setStage('active');
  };

  if (stage === 'ready') {
    return (
      <div className="ap-center-stage">
        <Card className="ap-ticket-card" style={{ textAlign: 'center', alignItems: 'center' }}>
          <Badge variant="gold">
            Ráfaga {turnNumber} de {totalTurns}
          </Badge>
          <h2 className="ap-ticket-title">
            {isMultiplayer ? `Turno de ${player.name}` : '¡Preparate para la ráfaga!'}
          </h2>
          <p className="ap-marquee__caption" style={{ color: 'var(--ink-secondary)' }}>
            Tenés <strong className="mono-num">{blitzSeconds} segundos</strong> para
            reconocer la mayor cantidad posible de películas por sus emojis. Cada acierto
            vale <strong>10 pts</strong> (+5 pts extra desde 3 aciertos seguidos).
          </p>
          <Button variant="primary" size="lg" onClick={handleStartBlitz}>
            <Play size={19} />
            <span>¡Arrancar reloj!</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (stage === 'summary') {
    const hits = played.filter((item) => item.guessed).length;
    return (
      <div className="ap-center-stage">
        <Card className="ap-ticket-card">
          <div className="ap-ticket-head">
            <Badge variant="gold">Tiempo cumplido</Badge>
            <Badge variant="success">+{score} pts</Badge>
          </div>

          <h2 className="ap-ticket-title">
            {isMultiplayer ? `${player.name}: ` : ''}
            {hits} {hits === 1 ? 'acierto' : 'aciertos'}
          </h2>
          <p style={{ color: 'var(--ink-secondary)' }}>
            Racha máxima: <strong className="mono-num">{maxStreak}</strong> seguidas.
          </p>

          {played.length > 0 && (
            <ul className="ap-history-list" role="list">
              {played.map((item, idx) => (
                <li key={`${item.movieId}-${idx}`} className="ap-history-item">
                  <div>
                    <span aria-hidden="true">{item.emojis} </span>
                    <strong>{item.movieTitle}</strong>{' '}
                    <span className="ap-history-meta">({item.movieYear})</span>
                  </div>
                  <Badge variant={item.guessed ? 'success' : 'danger'}>
                    {item.guessed ? (
                      <>
                        <Check size={13} aria-hidden="true" />
                        <span>+{item.points}</span>
                      </>
                    ) : (
                      <>
                        <X size={13} aria-hidden="true" />
                        <span>0</span>
                      </>
                    )}
                  </Badge>
                </li>
              ))}
            </ul>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onTurnComplete({
                playerId: player.id,
                playerName: player.name,
                hitsCount: hits,
                maxStreak,
                points: score,
                playedMovies: played,
              })
            }
          >
            <span>
              {turnNumber < totalTurns ? 'Siguiente jugador' : 'Ver podio final'}
            </span>
            <ArrowRight size={19} />
          </Button>
        </Card>
      </div>
    );
  }

  const isUrgent = secondsLeft <= 10;

  return (
    <div className="ap-stage-wrap">
      <div className="ap-hud">
        <div>
          <div className="ap-hud__badges">
            <Badge variant="felt">
              Turno {turnNumber}/{totalTurns}
            </Badge>
            <Badge variant="success" className="mono-num">
              {score} pts
            </Badge>
            {streak >= 2 && (
              <span className="ap-streak-badge">
                <Flame size={14} aria-hidden="true" />
                <span>Racha x{streak}</span>
              </span>
            )}
          </div>
          <h2 className="ap-hud__title">
            {isMultiplayer ? player.name : 'Ráfaga de Emojis'}
          </h2>
        </div>

        <div className={`ap-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
          <Timer size={20} aria-hidden="true" />
          <span className="ap-timer-value mono-num">{secondsLeft}s</span>
        </div>
      </div>

      {currentMovie && (
        <Card variant="felt" className="ap-marquee">
          <div className="ap-marquee__frame">
            <div className="ap-marquee__meta">
              <Badge variant="gold">
                {getMediaType(currentMovie) === 'series' ? (
                  <>
                    <Tv size={13} aria-hidden="true" />
                    <span>Serie</span>
                  </>
                ) : (
                  <>
                    <Film size={13} aria-hidden="true" />
                    <span>Película</span>
                  </>
                )}
              </Badge>
              <Badge variant="default">{currentMovie.year}</Badge>
              <Badge variant="default">{currentMovie.genre}</Badge>
            </div>
            <div className="ap-emoji-stage">{currentMovie.emojis}</div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="ap-blitz-actions">
            <div>
              <CardTitle>¿Qué película o serie es?</CardTitle>
              <CardSubtitle>Elegí rápido o pasá para no perder tiempo.</CardSubtitle>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={stage !== 'active' || secondsLeft <= 0}
              onClick={handleSkip}
            >
              <SkipForward size={16} />
              <span>Pasar</span>
            </Button>
          </div>
        </CardHeader>
        <CardBody>
          <div className="ap-choices-grid">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={stage !== 'active' || secondsLeft <= 0}
                className="ap-choice-btn"
                onClick={() => handlePickOption(option)}
              >
                <span className="ap-choice-btn__title">{option.title}</span>
                <span className="ap-choice-btn__year">{option.year}</span>
              </button>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
