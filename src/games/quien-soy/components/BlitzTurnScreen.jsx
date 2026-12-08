import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Play,
  SkipForward,
  Zap,
  X,
} from 'lucide-react';
import { Card, CardBody } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { CHARACTER_CATEGORIES } from '../data/characters';
import { playBasta, playCountdownBeep, playReveal, playTick } from '../../../lib/sound';

export function BlitzTurnScreen({
  player,
  turnNumber,
  totalTurns,
  cards,
  blitzSeconds,
  onTurnComplete,
}) {
  const [subPhase, setSubPhase] = useState('ready');
  const [cardIndex, setCardIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(blitzSeconds);
  const [results, setResults] = useState([]);
  const finishedRef = useRef(false);

  const currentCard = cards[cardIndex];
  const currentCategory = currentCard
    ? CHARACTER_CATEGORIES.find((c) => c.id === currentCard.category)?.label ||
      'Tarjeta'
    : '';

  const finishBlitz = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playBasta();
    setSubPhase('summary');
  };

  const handleCardAction = (guessed) => {
    if (subPhase !== 'running' || !currentCard || finishedRef.current) return;
    if (guessed) {
      playReveal();
    } else {
      playTick();
    }

    setResults((prev) => [
      ...prev,
      {
        id: currentCard.id,
        name: currentCard.name,
        categoryLabel: currentCategory,
        guessed,
      },
    ]);

    if (cardIndex + 1 >= cards.length) {
      finishBlitz();
    } else {
      setCardIndex((prev) => prev + 1);
    }
  };

  useEffect(() => {
    if (subPhase !== 'running') return;

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          finishBlitz();
          return 0;
        }
        const next = prev - 1;
        if (next <= 5) {
          playCountdownBeep(true);
        } else if (next <= 10) {
          playCountdownBeep(false);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subPhase]);

  useEffect(() => {
    if (subPhase !== 'running') return;

    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleCardAction(false);
      } else if (event.key === 'ArrowRight' || event.key === 'Enter') {
        event.preventDefault();
        handleCardAction(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subPhase, cardIndex, cards]);

  if (subPhase === 'ready') {
    return (
      <div className="qs-center-stage">
        <Card className="qs-privacy-card">
          <div className="qs-privacy-icon" aria-hidden="true">
            <Zap size={30} />
          </div>
          <div className="qs-meta-row">
            <Badge variant="felt">
              Turno {turnNumber} de {totalTurns}
            </Badge>
            <Badge variant="gold">Ráfaga · {blitzSeconds}s</Badge>
          </div>
          <p className="qs-eyebrow">Se prepara</p>
          <h2 className="qs-big-name">{player.name}</h2>
          <p className="qs-privacy-hint">
            Apuntá la pantalla hacia el grupo (o apoyá el celular en tu frente). El
            grupo te da pistas sin decir el nombre. Tenés{' '}
            <strong>{blitzSeconds} segundos</strong>.
          </p>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => {
              finishedRef.current = false;
              setSecondsLeft(blitzSeconds);
              setSubPhase('running');
            }}
          >
            <Play size={19} />
            <span>¡Comenzar ráfaga!</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (subPhase === 'running' && currentCard) {
    const hitsCount = results.filter((r) => r.guessed).length;
    const isUrgent = secondsLeft <= 10;

    return (
      <div className="qs-blitz-wrap">
        <div className="qs-hud">
          <div>
            <div className="qs-hud__badges">
              <Badge variant="felt">Adivina: {player.name}</Badge>
              <Badge variant="success">
                Aciertos: <span className="mono-num">{hitsCount}</span>
              </Badge>
            </div>
          </div>
          <div className={`qs-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
            <Clock size={19} aria-hidden="true" />
            <span className="mono-num qs-timer-value">{secondsLeft}s</span>
          </div>
        </div>

        <Card variant="felt" className="qs-blitz-card">
          <Badge variant="gold">{currentCategory}</Badge>
          <h2 className="qs-blitz-character">{currentCard.name}</h2>
          <p className="qs-blitz-keyboard-tip">
            Teclado: Flecha Izquierda (Pasar) · Flecha Derecha o Enter (¡Acertó!)
          </p>
        </Card>

        <div className="qs-blitz-controls">
          <Button
            variant="secondary"
            size="lg"
            className="qs-blitz-btn"
            onClick={() => handleCardAction(false)}
          >
            <SkipForward size={22} />
            <span>Pasar</span>
          </Button>
          <Button
            variant="primary"
            size="lg"
            className="qs-blitz-btn"
            onClick={() => handleCardAction(true)}
          >
            <Check size={22} />
            <span>¡Acertó! (+10 pts)</span>
          </Button>
        </div>
      </div>
    );
  }

  const hits = results.filter((r) => r.guessed);
  const points = hits.length * 10;

  return (
    <div className="qs-center-stage">
      <Card>
        <CardBody>
          <div className="qs-summary-head">
            <Badge variant="gold">Ráfaga terminada</Badge>
            <h2 className="qs-summary-title">
              {player.name} acertó {hits.length}{' '}
              {hits.length === 1 ? 'tarjeta' : 'tarjetas'} (+{points} pts)
            </h2>
          </div>

          {results.length > 0 ? (
            <ul className="qs-blitz-summary-list" role="list">
              {results.map((item, idx) => (
                <li
                  key={`${item.id}-${idx}`}
                  className={`qs-blitz-summary-item ${item.guessed ? 'is-hit' : 'is-pass'}`}
                >
                  <span>{item.name}</span>
                  <Badge variant={item.guessed ? 'success' : 'default'}>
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
          ) : (
            <p className="qs-privacy-hint">No se llegó a jugar ninguna tarjeta.</p>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onTurnComplete({
                playerId: player.id,
                playerName: player.name,
                points,
                hitsCount: hits.length,
                cardsPlayed: results,
              })
            }
          >
            <span>Continuar</span>
            <ArrowRight size={19} />
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
