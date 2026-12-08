import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flag, AlertCircle } from 'lucide-react';
import { Card, CardBody } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { startsWithRoundLetter } from '../engine/scoring';
import { playBasta, playCountdownBeep } from '../../../lib/sound';

export function PlayTurnScreen({
  player,
  roundNumber,
  totalRounds,
  letter,
  categories,
  turnSeconds,
  onSubmitTurn,
}) {
  const [answers, setAnswers] = useState(() => {
    const initial = {};
    categories.forEach((cat) => {
      initial[cat.id] = '';
    });
    return initial;
  });

  const [secondsLeft, setSecondsLeft] = useState(turnSeconds);
  const inputRefs = useRef([]);
  const submittedRef = useRef(false);
  const latestAnswersRef = useRef(answers);

  useEffect(() => {
    latestAnswersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    submittedRef.current = false;
    inputRefs.current[0]?.focus();
  }, [player.id, roundNumber]);

  const finishTurn = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    playBasta();
    onSubmitTurn(latestAnswersRef.current);
  };

  useEffect(() => {
    if (!turnSeconds || turnSeconds <= 0) return;

    setSecondsLeft(turnSeconds);
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          finishTurn();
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
  }, [player.id, roundNumber, turnSeconds]);

  const filledCount = categories.filter(
    (cat) => (answers[cat.id] || '').trim().length > 0
  ).length;

  const progressPct =
    turnSeconds > 0 ? Math.max(0, Math.round((secondsLeft / turnSeconds) * 100)) : 100;
  const isUrgent = turnSeconds > 0 && secondsLeft <= 10;

  const handleFieldKeyDown = (event, index) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      finishTurn();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const nextInput = inputRefs.current[index + 1];
      if (nextInput) {
        nextInput.focus();
      } else {
        finishTurn();
      }
    }
  };

  return (
    <div className="tf-turn-wrap">
      <div className="tf-turn-hud">
        <div className="tf-turn-hud__left">
          <div className="tf-mini-letter" aria-label={`Letra de la ronda: ${letter}`}>
            {letter}
          </div>
          <div>
            <div className="tf-turn-hud__badges">
              <Badge variant="felt">
                Ronda {roundNumber}/{totalRounds}
              </Badge>
              <Badge variant="gold">
                {filledCount}/{categories.length} completas
              </Badge>
            </div>
            <h2 className="tf-turn-hud__player">Turno de {player.name}</h2>
          </div>
        </div>

        <div className={`tf-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
          <Clock size={18} aria-hidden="true" />
          <span className="mono-num tf-timer-value">
            {turnSeconds > 0 ? `${secondsLeft}s` : 'Libre'}
          </span>
        </div>
      </div>

      {turnSeconds > 0 && (
        <div className="tf-timer-bar" aria-hidden="true">
          <div
            className={`tf-timer-bar__fill ${isUrgent ? 'is-urgent' : ''}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      <Card>
        <CardBody>
          <form
            className="tf-answers-form"
            onSubmit={(e) => {
              e.preventDefault();
              finishTurn();
            }}
          >
            <div className="tf-answers-grid">
              {categories.map((cat, idx) => {
                const value = answers[cat.id] || '';
                const hasText = value.trim().length > 0;
                const startsOk = hasText && startsWithRoundLetter(value, letter);

                return (
                  <div key={cat.id} className="tf-answer-field">
                    <div className="tf-answer-field__top">
                      <label htmlFor={`cat-input-${cat.id}`} className="tf-answer-label">
                        {cat.label}
                      </label>

                      {hasText && (
                        <span
                          className={`tf-inline-check ${startsOk ? 'is-ok' : 'is-warn'}`}
                        >
                          {startsOk ? (
                            <>
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <span>Empieza con {letter}</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle size={14} aria-hidden="true" />
                              <span>Debe empezar con {letter}</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <input
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      id={`cat-input-${cat.id}`}
                      type="text"
                      autoComplete="off"
                      className="tf-input tf-input--lg"
                      value={value}
                      placeholder={cat.placeholder || `Con ${letter}...`}
                      onKeyDown={(e) => handleFieldKeyDown(e, idx)}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [cat.id]: e.target.value,
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>

            <div className="tf-basta-footer">
              <p className="tf-basta-tip">
                Tip: usá <strong>Enter</strong> para saltar al siguiente campo o{' '}
                <strong>Ctrl + Enter</strong> para gritar ¡BASTA!.
              </p>
              <Button type="submit" variant="primary" size="lg" className="tf-basta-btn">
                <Flag size={20} />
                <span>¡BASTA! Terminar turno</span>
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
