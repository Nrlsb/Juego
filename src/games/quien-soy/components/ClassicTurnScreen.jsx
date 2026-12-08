import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Minus,
  Plus,
  XCircle,
} from 'lucide-react';
import { Card, CardBody } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { CHARACTER_CATEGORIES } from '../data/characters';
import { calculateClassicPoints } from '../engine/matching';
import { playBasta, playCountdownBeep, playReveal, playTick } from '../../../lib/sound';

export function ClassicTurnScreen({
  player,
  turnNumber,
  totalTurns,
  card,
  turnSeconds,
  onTurnComplete,
}) {
  const [subPhase, setSubPhase] = useState('hide_from_guesser');
  const [questionCount, setQuestionCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isPeeking, setIsPeeking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(turnSeconds);
  const [outcome, setOutcome] = useState(null);
  const finishedRef = useRef(false);

  const categoryLabel =
    card.categoryLabel ||
    CHARACTER_CATEGORIES.find((c) => c.id === card.category)?.label ||
    'Personaje';

  const availableHints = card.hints || [];
  const hasWrittenHints = availableHints.length > 0;
  const maxHints = hasWrittenHints ? availableHints.length : 3;
  const possiblePoints = calculateClassicPoints({ guessed: true, hintsUsed });

  const resolveTurn = (guessed) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const points = calculateClassicPoints({ guessed, hintsUsed });
    if (guessed) {
      playReveal();
    } else {
      playBasta();
    }
    setOutcome({ guessed, points });
    setSubPhase('turn_result');
  };

  useEffect(() => {
    if (subPhase !== 'asking' || !turnSeconds || turnSeconds <= 0) return;

    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          resolveTurn(false);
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
  }, [subPhase, turnSeconds]);

  if (subPhase === 'hide_from_guesser') {
    return (
      <div className="qs-center-stage">
        <Card className="qs-privacy-card">
          <div className="qs-privacy-icon" aria-hidden="true">
            <EyeOff size={30} />
          </div>
          <div className="qs-meta-row">
            <Badge variant="felt">
              Turno {turnNumber} de {totalTurns}
            </Badge>
            <Badge variant="gold">Modo Clásico</Badge>
          </div>
          <p className="qs-eyebrow">¡Que no mire la pantalla!</p>
          <h2 className="qs-big-name">{player.name}</h2>
          <p className="qs-privacy-hint">
            Girá el dispositivo hacia el resto del grupo (o que {player.name} mire
            hacia otro lado) para revelar su personaje secreto.
          </p>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => {
              playReveal();
              setSubPhase('show_to_group');
            }}
          >
            <Eye size={19} />
            <span>Mostrar personaje al grupo</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (subPhase === 'show_to_group') {
    return (
      <div className="qs-center-stage">
        <Card variant="felt" className="qs-secret-card">
          <div className="qs-meta-row">
            <Badge variant="gold">{categoryLabel}</Badge>
            <Badge variant="default">Solo para el grupo</Badge>
          </div>
          <p className="qs-secret-label">{player.name} es:</p>
          <h2 className="qs-secret-character">{card.name}</h2>
          <p className="qs-secret-note">
            Memorícenlo bien (o apoyen la pantalla frente a su frente) y toquen abajo
            para empezar la ronda de preguntas.
          </p>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => setSubPhase('asking')}
          >
            <EyeOff size={18} />
            <span>Ocultar y comenzar preguntas</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (subPhase === 'asking') {
    const isUrgent = turnSeconds > 0 && secondsLeft <= 10;

    return (
      <div className="qs-turn-wrap">
        <div className="qs-hud">
          <div>
            <div className="qs-hud__badges">
              <Badge variant="felt">
                Turno {turnNumber}/{totalTurns}
              </Badge>
              <Badge variant="gold">{categoryLabel}</Badge>
              <Badge variant="success">En juego: {possiblePoints} pts</Badge>
            </div>
            <h2 className="qs-hud__title">Adivina {player.name}</h2>
          </div>

          {turnSeconds > 0 && (
            <div className={`qs-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
              <Clock size={18} aria-hidden="true" />
              <span className="mono-num qs-timer-value">{secondsLeft}s</span>
            </div>
          )}
        </div>

        <Card>
          <CardBody>
            <div className="qs-asking-grid">
              <div className="qs-counter-panel">
                <div>
                  <span className="qs-counter-label">Preguntas de Sí o No</span>
                  <div className="qs-counter-num mono-num">{questionCount}</div>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setQuestionCount((prev) => prev + 1)}
                >
                  <Plus size={17} />
                  <span>+1 Pregunta</span>
                </Button>
              </div>

              <div className="qs-peek-panel">
                <button
                  type="button"
                  className="qs-peek-toggle"
                  aria-expanded={isPeeking}
                  onClick={() => setIsPeeking((prev) => !prev)}
                >
                  {isPeeking ? <EyeOff size={17} /> : <Eye size={17} />}
                  <span>
                    {isPeeking
                      ? 'Ocultar tarjeta'
                      : 'Espiar tarjeta (solo el grupo si se olvidó)'}
                  </span>
                </button>
                {isPeeking && (
                  <div className="qs-peek-box" role="status">
                    <strong>{card.name}</strong> ({categoryLabel})
                  </div>
                )}
              </div>
            </div>

            <div className="qs-hints-section">
              <div className="qs-hints-head">
                <h3>
                  <Lightbulb size={17} aria-hidden="true" />
                  <span>
                    {hasWrittenHints
                      ? 'Pistas opcionales (-20 pts cada una)'
                      : 'Pistas dadas en voz alta (-20 pts cada una)'}
                  </span>
                </h3>

                <div className="qs-hints-actions">
                  {!hasWrittenHints && hintsUsed > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setHintsUsed((prev) => Math.max(0, prev - 1))}
                    >
                      <Minus size={15} />
                      <span>Deshacer</span>
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={hintsUsed >= maxHints}
                    onClick={() => {
                      playTick();
                      setHintsUsed((prev) => Math.min(maxHints, prev + 1));
                    }}
                  >
                    <HelpCircle size={15} />
                    <span>
                      {hintsUsed >= maxHints
                        ? 'Sin más pistas'
                        : hasWrittenHints
                          ? `Pedir pista (${hintsUsed}/${maxHints})`
                          : `Marcar pista dada (${hintsUsed}/${maxHints})`}
                    </span>
                  </Button>
                </div>
              </div>

              {hasWrittenHints ? (
                hintsUsed > 0 && (
                  <ul className="qs-hints-list">
                    {availableHints.slice(0, hintsUsed).map((hint, idx) => (
                      <li key={idx}>
                        <strong>Pista {idx + 1}:</strong> {hint}
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div className="qs-spoken-hints-row" aria-live="polite">
                  {Array.from({ length: maxHints }).map((_, idx) => {
                    const used = idx < hintsUsed;
                    return (
                      <div
                        key={idx}
                        className={`qs-spoken-hint-pill ${used ? 'is-used' : ''}`}
                      >
                        {used ? (
                          <CheckCircle2 size={15} aria-hidden="true" />
                        ) : (
                          <Lightbulb size={15} aria-hidden="true" />
                        )}
                        <span>
                          Pista {idx + 1}: {used ? 'Dada (-20)' : 'Disponible'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="qs-asking-actions">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => resolveTurn(false)}
              >
                <XCircle size={19} />
                <span>Me rindo (0 pts)</span>
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={() => resolveTurn(true)}
              >
                <CheckCircle2 size={19} />
                <span>¡Lo adiviné! (+{possiblePoints} pts)</span>
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="qs-center-stage">
      <Card className="qs-result-card">
        <div className="qs-meta-row">
          <Badge variant={outcome?.guessed ? 'success' : 'danger'}>
            {outcome?.guessed ? (
              <>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>¡Adivinado!</span>
              </>
            ) : (
              <>
                <XCircle size={14} aria-hidden="true" />
                <span>No se adivinó</span>
              </>
            )}
          </Badge>
          <Badge variant="gold">+{outcome?.points ?? 0} pts</Badge>
        </div>

        <p className="qs-eyebrow">{player.name} era:</p>
        <h2 className="qs-big-name">{card.name}</h2>
        <p className="qs-privacy-hint">
          Preguntas hechas: <strong className="mono-num">{questionCount}</strong> ·
          Pistas usadas: <strong className="mono-num">{hintsUsed}</strong>
        </p>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() =>
            onTurnComplete({
              playerId: player.id,
              playerName: player.name,
              cardName: card.name,
              categoryLabel,
              guessed: Boolean(outcome?.guessed),
              points: outcome?.points ?? 0,
            })
          }
        >
          <span>Continuar</span>
          <ArrowRight size={19} />
        </Button>
      </Card>
    </div>
  );
}
