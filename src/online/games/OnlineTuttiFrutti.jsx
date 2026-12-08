import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flag,
  Home,
  Play,
  RotateCcw,
  Trophy,
  User,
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
import { startsWithRoundLetter } from '../../games/tutti-frutti/engine/scoring';
import { playBasta, playCountdownBeep, playWin } from '../../lib/sound';
import '../../games/tutti-frutti/TuttiFruttiGame.css';

function renderStatusBadge(cell) {
  if (cell.status === 'unique') {
    return (
      <Badge variant="success">
        <Check size={13} aria-hidden="true" />
        <span>+10 Única</span>
      </Badge>
    );
  }
  if (cell.status === 'repeated') {
    return (
      <Badge variant="warn">
        <Copy size={13} aria-hidden="true" />
        <span>+5 Repetida</span>
      </Badge>
    );
  }
  if (cell.status === 'rejected') {
    return (
      <Badge variant="danger">
        <X size={13} aria-hidden="true" />
        <span>0 Rechazada</span>
      </Badge>
    );
  }
  if (cell.status === 'invalid') {
    return (
      <Badge variant="danger">
        <X size={13} aria-hidden="true" />
        <span>0 Otra letra</span>
      </Badge>
    );
  }
  return <Badge variant="default">0 Vacía</Badge>;
}

export function OnlineTuttiFrutti({
  gameState,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const draftTimerRef = useRef(null);
  const tickedEndsAtRef = useRef(null);

  useEffect(() => {
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    setAnswers(gameState.myDraft || {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.roundNumber, gameState.phase]);

  useEffect(() => {
    return () => {
      if (draftTimerRef.current) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (gameState.phase !== 'playing' || !gameState.endsAt) {
      setSecondsLeft(0);
      tickedEndsAtRef.current = null;
      return undefined;
    }

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((gameState.endsAt - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
      if (remaining > 0 && remaining <= 5) {
        playCountdownBeep(true);
      } else if (remaining > 5 && remaining <= 10) {
        playCountdownBeep(false);
      }
      if (remaining === 0 && tickedEndsAtRef.current !== gameState.endsAt) {
        tickedEndsAtRef.current = gameState.endsAt;
        onAction('tick');
      }
    };

    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [gameState.phase, gameState.endsAt, onAction]);

  useEffect(() => {
    if (gameState.phase === 'finished') {
      playWin();
    }
  }, [gameState.phase]);

  const handleChangeAnswer = (catId, value) => {
    const next = { ...answers, [catId]: value };
    setAnswers(next);
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
    }
    draftTimerRef.current = window.setTimeout(() => {
      draftTimerRef.current = null;
      onAction('draft', { answers: next });
    }, 400);
  };

  const handleCallBasta = (event) => {
    event.preventDefault();
    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    playBasta();
    onAction('basta', { answers });
  };

  if (gameState.phase === 'playing') {
    const filledCount = gameState.categories.filter(
      (c) => (answers[c.id] || '').trim().length > 0
    ).length;
    const isUrgent = gameState.turnSeconds > 0 && secondsLeft <= 10;
    const pct =
      gameState.turnSeconds > 0
        ? Math.max(0, Math.round((secondsLeft / gameState.turnSeconds) * 100))
        : 100;

    return (
      <div className="tf-turn-wrap">
        <div className="tf-turn-hud">
          <div className="tf-turn-hud__left">
            <div
              className="tf-mini-letter"
              aria-label={`Letra de la ronda: ${gameState.currentLetter}`}
            >
              {gameState.currentLetter}
            </div>
            <div>
              <div className="tf-turn-hud__badges">
                <Badge variant="felt">
                  Ronda {gameState.roundNumber}/{gameState.totalRounds}
                </Badge>
                <Badge variant="gold">
                  {filledCount}/{gameState.categories.length} completas
                </Badge>
                <Badge variant="success">Todos juegan a la vez</Badge>
              </div>
              <h2 className="tf-turn-hud__player">
                ¡Completá rápido antes de que griten ¡BASTA!!
              </h2>
            </div>
          </div>

          <div className={`tf-timer-box ${isUrgent ? 'is-urgent' : ''}`}>
            <Clock size={18} aria-hidden="true" />
            <span className="mono-num tf-timer-value">
              {gameState.turnSeconds > 0 ? `${secondsLeft}s` : 'Libre'}
            </span>
          </div>
        </div>

        {gameState.turnSeconds > 0 && (
          <div className="tf-timer-bar" aria-hidden="true">
            <div
              className={`tf-timer-bar__fill ${isUrgent ? 'is-urgent' : ''}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        )}

        <Card>
          <CardBody>
            <form className="tf-answers-form" onSubmit={handleCallBasta}>
              <div className="tf-answers-grid">
                {gameState.categories.map((cat) => {
                  const val = answers[cat.id] || '';
                  const hasText = val.trim().length > 0;
                  const ok =
                    hasText && startsWithRoundLetter(val, gameState.currentLetter);
                  return (
                    <div key={cat.id} className="tf-answer-field">
                      <div className="tf-answer-field__top">
                        <label
                          htmlFor={`online-tf-${cat.id}`}
                          className="tf-answer-label"
                        >
                          {cat.label}
                        </label>
                        {hasText && (
                          <span
                            className={`tf-inline-check ${ok ? 'is-ok' : 'is-warn'}`}
                          >
                            {ok ? (
                              <>
                                <CheckCircle2 size={14} aria-hidden="true" />
                                <span>Empieza con {gameState.currentLetter}</span>
                              </>
                            ) : (
                              <>
                                <AlertCircle size={14} aria-hidden="true" />
                                <span>Debe empezar con {gameState.currentLetter}</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <input
                        id={`online-tf-${cat.id}`}
                        type="text"
                        autoComplete="off"
                        className="tf-input tf-input--lg"
                        value={val}
                        placeholder={cat.placeholder || `Con ${gameState.currentLetter}...`}
                        onChange={(e) => handleChangeAnswer(cat.id, e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="tf-basta-footer">
                <p className="tf-basta-tip">
                  El primero en tocar <strong>¡BASTA!</strong> frena la ronda para toda
                  la sala.
                </p>
                <Button type="submit" variant="primary" size="lg" className="tf-basta-btn">
                  <Flag size={20} />
                  <span>¡BASTA! Cerrar ronda</span>
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (gameState.phase === 'review' && gameState.roundScoring) {
    const { cells, totalsByPlayer } = gameState.roundScoring;

    return (
      <div className="tf-review-wrap">
        <Card variant="felt" className="tf-review-banner">
          <div className="tf-review-banner__inner">
            <div>
              <div className="tf-review-banner__badges">
                <Badge variant="gold">
                  Ronda {gameState.roundNumber} de {gameState.totalRounds}
                </Badge>
                <Badge variant="default">Letra {gameState.currentLetter}</Badge>
                {gameState.bastaCallerName && (
                  <Badge variant="warn">{gameState.bastaCallerName}</Badge>
                )}
              </div>
              <h2 className="tf-review-banner__title">Revisión en tiempo real</h2>
              <p className="tf-review-banner__sub">
                Cualquiera puede aprobar o rechazar palabras dudosas y todos ven el
                recálculo al instante.
              </p>
            </div>
            <div className="tf-review-letter-badge" aria-hidden="true">
              {gameState.currentLetter}
            </div>
          </div>
        </Card>

        <div className="tf-review-categories">
          {gameState.categories.map((category) => (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle as="h3">{category.label}</CardTitle>
                <CardSubtitle>Letra {gameState.currentLetter}</CardSubtitle>
              </CardHeader>
              <CardBody>
                <div className="tf-review-list">
                  {gameState.players.map((player) => {
                    const cell = cells[player.id]?.[category.id];
                    const cellKey = `${player.id}:${category.id}`;
                    const hasText = Boolean(cell?.raw);
                    const isApproved = cell?.isValid;

                    return (
                      <div key={player.id} className="tf-review-item">
                        <div className="tf-review-item__player">
                          <span className="tf-review-item__icon" aria-hidden="true">
                            <User size={15} />
                          </span>
                          <span className="tf-review-item__name">{player.name}</span>
                        </div>

                        <div className="tf-review-item__answer">
                          {hasText ? (
                            <span className="tf-answer-word">{cell.raw}</span>
                          ) : (
                            <span className="tf-answer-empty">— Sin respuesta —</span>
                          )}
                        </div>

                        <div className="tf-review-item__actions">
                          {renderStatusBadge(cell)}
                          {hasText && (
                            <button
                              type="button"
                              className={`tf-judge-btn ${
                                isApproved ? 'is-approved' : 'is-rejected'
                              }`}
                              onClick={() =>
                                onAction('toggle_override', {
                                  cellKey,
                                  approve: !isApproved,
                                })
                              }
                            >
                              {isApproved ? (
                                <>
                                  <X size={14} aria-hidden="true" />
                                  <span>Rechazar</span>
                                </>
                              ) : (
                                <>
                                  <Check size={14} aria-hidden="true" />
                                  <span>Aprobar</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>

        <Card className="tf-review-summary">
          <CardBody>
            <div className="tf-review-summary__inner">
              <div className="tf-round-totals">
                {gameState.players.map((p) => (
                  <div key={p.id} className="tf-round-total-chip">
                    <span className="tf-round-total-chip__name">{p.name}</span>
                    <span className="mono-num tf-round-total-chip__pts">
                      +{totalsByPlayer[p.id] ?? 0} pts
                    </span>
                  </div>
                ))}
              </div>

              {isHost ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => onAction('confirm_round')}
                >
                  <span>
                    {gameState.roundNumber < gameState.totalRounds
                      ? 'Confirmar ronda'
                      : 'Ver podio final'}
                  </span>
                </Button>
              ) : (
                <Badge variant="gold">
                  Esperando a que el anfitrión confirme la ronda...
                </Badge>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const isFinal = gameState.phase === 'finished';
  const standings = [...gameState.players]
    .map((player) => {
      const total = gameState.roundHistory.reduce(
        (acc, r) => acc + (r.totalsByPlayer[player.id] ?? 0),
        0
      );
      return { ...player, total };
    })
    .sort((a, b) => b.total - a.total);

  return (
    <div className="tf-scoreboard-wrap">
      {isFinal && (
        <Card variant="felt" className="tf-podium-hero">
          <div className="tf-podium-hero__content">
            <div className="tf-podium-trophy" aria-hidden="true">
              <Trophy size={36} />
            </div>
            <Badge variant="gold">Partida finalizada</Badge>
            <h2 className="tf-podium-title">¡Ganó {standings[0]?.name}!</h2>
            <p className="tf-podium-sub">
              Puntaje máximo:{' '}
              <strong className="mono-num">{standings[0]?.total ?? 0} puntos</strong>
            </p>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {isFinal
              ? 'Tabla final'
              : `Tabla tras la ronda ${gameState.roundNumber} de ${gameState.totalRounds}`}
          </CardTitle>
        </CardHeader>
        <CardBody>
          <div className="tf-table-scroll">
            <table className="tf-standings-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Jugador</th>
                  {gameState.roundHistory.map((r) => (
                    <th key={r.roundNumber} scope="col" className="is-num">
                      R{r.roundNumber} ({r.letter})
                    </th>
                  ))}
                  <th scope="col" className="is-num">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {standings.map((p, idx) => (
                  <tr key={p.id} className={idx === 0 && isFinal ? 'is-leader' : ''}>
                    <td>
                      <span className={`tf-rank-pill rank-${idx + 1}`}>
                        {idx === 0 && <Award size={14} aria-hidden="true" />}
                        <span>{idx + 1}°</span>
                      </span>
                    </td>
                    <td className="tf-standings-name">{p.name}</td>
                    {gameState.roundHistory.map((r) => (
                      <td key={r.roundNumber} className="is-num mono-num">
                        {r.totalsByPlayer[p.id] ?? 0}
                      </td>
                    ))}
                    <td className="is-num mono-num tf-standings-total">{p.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="tf-scoreboard-actions">
            {isHost ? (
              <>
                {!isFinal ? (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onAction('next_round')}
                  >
                    <Play size={19} />
                    <span>Siguiente ronda</span>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onAction('rematch')}
                  >
                    <RotateCcw size={18} />
                    <span>Jugar revancha</span>
                  </Button>
                )}
                <Button variant="secondary" size="md" onClick={onReturnLobby}>
                  <Home size={17} />
                  <span>Volver al lobby de la sala</span>
                </Button>
              </>
            ) : (
              <Badge variant="gold">
                Esperando al anfitrión para continuar...
              </Badge>
            )}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
