import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  SkipForward,
  Timer,
  X,
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { PassDeviceScreen } from '../../../components/PassDeviceScreen/PassDeviceScreen';
import { getMediaType } from '../engine/movieEngine';
import { playBasta, playCountdownBeep, playReveal, playTick } from '../../../lib/sound';

export function MimicaTurnScreen({
  player,
  turnNumber,
  totalTurns,
  movies,
  mimicaSeconds,
  onTurnComplete,
}) {
  const [stage, setStage] = useState('handoff');
  const [secondsLeft, setSecondsLeft] = useState(mimicaSeconds);
  const [cursor, setCursor] = useState(0);
  const [hideCard, setHideCard] = useState(false);
  const [played, setPlayed] = useState([]);
  const finishedRef = useRef(false);

  const currentMovie = movies[cursor % movies.length];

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

  const handleReady = () => {
    finishedRef.current = false;
    setSecondsLeft(mimicaSeconds);
    setStage('active');
  };

  const handleAction = (guessed) => {
    if (
      stage !== 'active' ||
      secondsLeft <= 0 ||
      finishedRef.current ||
      !currentMovie
    ) {
      return;
    }
    if (guessed) {
      playReveal();
    } else {
      playTick();
    }
    setPlayed((prev) => [
      ...prev,
      {
        movieId: currentMovie.id,
        movieTitle: currentMovie.title,
        movieYear: currentMovie.year,
        emojis: currentMovie.emojis,
        guessed,
        points: guessed ? 10 : 0,
      },
    ]);
    setCursor((prev) => prev + 1);
    setHideCard(false);
  };

  const handleEndEarly = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playBasta();
    setStage('summary');
  };

  if (stage === 'handoff') {
    return (
      <PassDeviceScreen
        playerName={player.name}
        roundLabel={`Turno ${turnNumber} de ${totalTurns}`}
        contextBadge="Mímica en Grupo"
        hint="Solo vos podés mirar la pantalla. Actuá, tarareá o describí la película sin decir palabras del título."
        buttonLabel="Ver mi película y arrancar"
        onReady={handleReady}
      />
    );
  }

  if (stage === 'summary') {
    const hits = played.filter((item) => item.guessed).length;
    const points = hits * 10;

    return (
      <div className="ap-center-stage">
        <Card className="ap-ticket-card">
          <div className="ap-ticket-head">
            <Badge variant="gold">Fin del turno de {player.name}</Badge>
            <Badge variant="success">+{points} pts</Badge>
          </div>
          <h2 className="ap-ticket-title">
            {hits} {hits === 1 ? 'película adivinada' : 'películas adivinadas'}
          </h2>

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
                        <span>+10 pts</span>
                      </>
                    ) : (
                      <>
                        <X size={13} aria-hidden="true" />
                        <span>Pasada</span>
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
                points,
                playedMovies: played,
              })
            }
          >
            <span>
              {turnNumber < totalTurns ? 'Pasar al siguiente jugador' : 'Ver podio final'}
            </span>
            <ArrowRight size={19} />
          </Button>
        </Card>
      </div>
    );
  }

  const hitsSoFar = played.filter((item) => item.guessed).length;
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
              {hitsSoFar * 10} pts
            </Badge>
          </div>
          <h2 className="ap-hud__title">Actúa {player.name}</h2>
        </div>

        <div className="ap-hud__right">
          <div className={`ap-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
            <Timer size={20} aria-hidden="true" />
            <span className="ap-timer-value mono-num">{secondsLeft}s</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleEndEarly}>
            Terminar turno
          </Button>
        </div>
      </div>

      {currentMovie && (
        <Card variant="felt" className="ap-mimica-secret-card">
          <Badge variant="gold">
            {getMediaType(currentMovie) === 'series'
              ? 'Serie secreta'
              : 'Película secreta'}
          </Badge>
          {hideCard ? (
            <p className="ap-mimica-synopsis" style={{ padding: '2rem 0' }}>
              Título oculto por privacidad. Tocá el botón para volver a verlo.
            </p>
          ) : (
            <>
              <h2 className="ap-mimica-title">{currentMovie.title}</h2>
              <div className="ap-marquee__meta">
                <Badge variant="default">{currentMovie.year}</Badge>
                <Badge variant="default">{currentMovie.genre}</Badge>
              </div>
              <p className="ap-mimica-synopsis">{currentMovie.synopsis}</p>
            </>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setHideCard((prev) => !prev)}
          >
            {hideCard ? <Eye size={16} /> : <EyeOff size={16} />}
            <span>{hideCard ? 'Mostrar título' : 'Ocultar pantalla'}</span>
          </Button>
        </Card>
      )}

      <div className="ap-mimica-controls">
        <Button
          variant="primary"
          size="lg"
          className="ap-mimica-btn"
          disabled={stage !== 'active' || secondsLeft <= 0}
          onClick={() => handleAction(true)}
        >
          <Check size={22} />
          <span>¡La adivinaron! (+10 pts)</span>
        </Button>
        <Button
          variant="secondary"
          size="lg"
          className="ap-mimica-btn"
          disabled={stage !== 'active' || secondsLeft <= 0}
          onClick={() => handleAction(false)}
        >
          <SkipForward size={22} />
          <span>Pasar película</span>
        </Button>
      </div>
    </div>
  );
}
