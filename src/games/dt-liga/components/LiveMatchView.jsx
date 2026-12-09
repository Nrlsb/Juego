import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  FastForward,
  Pause,
  Play,
  SkipForward,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import {
  FORMATION_IDS,
  FORMATIONS,
  MENTALITIES,
  POS_LABELS,
  PRESSING_STYLES,
} from '../engine/constants.js';
import {
  extractCompactStats,
  makeLiveSubstitution,
  resolvePenaltiesInstant,
  setLiveAutoSubs,
  stepLiveMatch,
  stepPenaltyKick,
  updateLiveTactics,
} from '../engine/matchEngine.js';
import { ClubCrest } from './ClubCrest';
import { playGoal, playWhistle } from '../../../lib/sound';

export function LiveMatchView({
  initialLiveMatch,
  userClubId,
  otherRoundMatches = [],
  onToggleAutoSubs,
  onFinishMatch,
}) {
  const [match, setMatch] = useState(() => structuredClone(initialLiveMatch));
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(2); // 1x | 2x | 4x
  const [outId, setOutId] = useState('');
  const [inId, setInId] = useState('');
  const [notifiedEnd, setNotifiedEnd] = useState(false);

  const userSide =
    match.home.id === userClubId ? 'home' : match.away.id === userClubId ? 'away' : null;
  const userTeam = userSide ? match[userSide] : null;
  const stats = useMemo(() => extractCompactStats(match), [match]);

  useEffect(() => {
    playWhistle();
  }, []);

  useEffect(() => {
    if (
      !isPlaying ||
      match.phase === 'finished' ||
      match.phase === 'halftime' ||
      match.phase === 'penalties'
    ) {
      return undefined;
    }

    const intervalMs = speed === 4 ? 120 : speed === 2 ? 260 : 520;
    const timer = window.setInterval(() => {
      setMatch((prev) => {
        if (prev.phase === 'finished' || prev.phase === 'halftime') return prev;
        const prevGoals = prev.homeGoals + prev.awayGoals;
        const next = structuredClone(prev);
        stepLiveMatch(next, 1);
        const nextGoals = next.homeGoals + next.awayGoals;
        if (nextGoals > prevGoals) {
          playGoal();
        }
        if (next.phase === 'finished' && !notifiedEnd) {
          playWhistle();
          setNotifiedEnd(true);
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, match.phase, notifiedEnd]);

  const handleResumeSecondHalf = () => {
    setMatch((prev) => {
      const next = structuredClone(prev);
      stepLiveMatch(next, 1);
      return next;
    });
    setIsPlaying(true);
  };

  const handleSkipToEnd = () => {
    setIsPlaying(false);
    setMatch((prev) => {
      const next = structuredClone(prev);
      stepLiveMatch(next, 120);
      if (next.phase === 'halftime' || next.phase === 'second_half') {
        stepLiveMatch(next, 120);
      }
      if (next.phase === 'penalties') {
        resolvePenaltiesInstant(next);
      }
      return next;
    });
    playWhistle();
  };

  const handleStepPenalty = () => {
    setMatch((prev) => {
      if (prev.phase !== 'penalties') return prev;
      const next = structuredClone(prev);
      const { scored, finished } = stepPenaltyKick(next);
      if (scored) playGoal();
      if (finished) playWhistle();
      return next;
    });
  };

  const handleResolvePenalties = () => {
    setMatch((prev) => {
      if (prev.phase !== 'penalties') return prev;
      const next = structuredClone(prev);
      resolvePenaltiesInstant(next);
      playWhistle();
      return next;
    });
  };

  const handleChangeTactic = (key, val) => {
    if (!userSide) return;
    setMatch((prev) => {
      const next = structuredClone(prev);
      updateLiveTactics(next, userSide, { [key]: val });
      return next;
    });
  };

  const handleConfirmSub = () => {
    if (!userSide || !outId || !inId) return;
    setMatch((prev) => {
      const next = structuredClone(prev);
      const ok = makeLiveSubstitution(next, userSide, outId, inId);
      if (ok) {
        setOutId('');
        setInId('');
      }
      return next;
    });
  };

  const handleToggleAutoSubs = () => {
    const nextEnabled = !match.autoSubsForUser;
    setMatch((prev) => {
      const next = structuredClone(prev);
      setLiveAutoSubs(next, nextEnabled);
      return next;
    });
    onToggleAutoSubs?.(nextEnabled);
  };

  const reversedEvents = useMemo(() => [...match.events].reverse(), [match.events]);

  return (
    <div className="dt-live">
      <Card variant="felt" className="dt-live__scoreboard">
        <div className="dt-live__meta">
          <Badge variant="gold">{match.label}</Badge>
          <span className="dt-live__clock mono-num">
            {match.phase === 'finished'
              ? 'FINAL'
              : match.phase === 'penalties'
              ? 'PENALES'
              : match.phase === 'halftime'
              ? 'ENTRETIEMPO'
              : `${match.minute}'`}
          </span>
          <span className="dt-live__stadium">{match.home.stadium}</span>
        </div>

        <div className="dt-live__teams">
          <div className="dt-live__side dt-live__side--home">
            <div>
              <strong>{match.home.name}</strong>
              <span>{match.home.tactics.formation}</span>
            </div>
            <ClubCrest
              logo={match.home.logo}
              colors={match.home.colors}
              shortName={match.home.shortName}
              size={50}
            />
          </div>

          <div className="dt-live__score mono-num">
            <span>{match.homeGoals}</span>
            <span className="dt-live__dash">-</span>
            <span>{match.awayGoals}</span>
          </div>

          <div className="dt-live__side dt-live__side--away">
            <ClubCrest
              logo={match.away.logo}
              colors={match.away.colors}
              shortName={match.away.shortName}
              size={50}
            />
            <div>
              <strong>{match.away.name}</strong>
              <span>{match.away.tactics.formation}</span>
            </div>
          </div>
        </div>

        {match.priorHomeGoals != null && match.priorAwayGoals != null && (
          <div className="dt-live__agg mono-num">
            Global: {match.home.shortName} {match.homeGoals + match.priorHomeGoals} -{' '}
            {match.awayGoals + match.priorAwayGoals} {match.away.shortName}
          </div>
        )}

        {match.penalties && (
          <div className="dt-live__penalties">
            Penales: {match.home.shortName} {match.penalties.home} - {match.penalties.away}{' '}
            {match.away.shortName}
          </div>
        )}

        <div className="dt-live__controls">
          {match.phase === 'penalties' ? (
            <Badge variant="gold">Definición por penales en curso</Badge>
          ) : match.phase === 'halftime' ? (
            <Button variant="primary" size="md" onClick={handleResumeSecondHalf}>
              <Play size={17} />
              <span>Iniciar 2° Tiempo</span>
            </Button>
          ) : match.phase !== 'finished' ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsPlaying((v) => !v)}
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                <span>{isPlaying ? 'Pausar' : 'Reanudar'}</span>
              </Button>
              {[1, 2, 4].map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`dt-pill dt-pill--dark ${speed === s ? 'is-active' : ''}`}
                  onClick={() => setSpeed(s)}
                >
                  <FastForward size={13} />
                  <span>{s}x</span>
                </button>
              ))}
              <Button variant="gold" size="sm" onClick={handleSkipToEnd}>
                <SkipForward size={16} />
                <span>Ir al final</span>
              </Button>
            </>
          ) : (
            <Button variant="primary" size="lg" onClick={() => onFinishMatch(match)}>
              <span>Finalizar y Ver Fecha</span>
            </Button>
          )}
        </div>
      </Card>

      {match.phase === 'penalties' && match.penaltyShootout && (
        <Card className="dt-penalties-card">
          <CardHeader>
            <div className="dt-row-between">
              <CardTitle>Definición por Penales</CardTitle>
              <Badge variant="gold" className="mono-num">
                {match.home.shortName} {match.penaltyShootout.homeScore} -{' '}
                {match.penaltyShootout.awayScore} {match.away.shortName}
              </Badge>
            </div>
          </CardHeader>
          <CardBody>
            <div className="dt-penalties-grid">
              <div className="dt-penalties-row">
                <strong>{match.home.name}</strong>
                <div className="dt-pen-dots">
                  {Array.from({
                    length: Math.max(5, match.penaltyShootout.homeKicks.length),
                  }).map((_, i) => {
                    const k = match.penaltyShootout.homeKicks[i];
                    return (
                      <span
                        key={i}
                        className={`dt-pen-dot ${
                          k ? (k.scored ? 'is-goal' : 'is-miss') : ''
                        }`}
                        title={k ? `${k.takerName}: ${k.scored ? 'Gol' : 'Falló'}` : 'Pendiente'}
                      >
                        {k ? (k.scored ? '✓' : '✕') : '•'}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="dt-penalties-row">
                <strong>{match.away.name}</strong>
                <div className="dt-pen-dots">
                  {Array.from({
                    length: Math.max(5, match.penaltyShootout.awayKicks.length),
                  }).map((_, i) => {
                    const k = match.penaltyShootout.awayKicks[i];
                    return (
                      <span
                        key={i}
                        className={`dt-pen-dot ${
                          k ? (k.scored ? 'is-goal' : 'is-miss') : ''
                        }`}
                        title={k ? `${k.takerName}: ${k.scored ? 'Gol' : 'Falló'}` : 'Pendiente'}
                      >
                        {k ? (k.scored ? '✓' : '✕') : '•'}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {!match.penaltyShootout.finished && (
              <div className="dt-penalties-actions">
                <span className="dt-muted">
                  Turno:{' '}
                  <strong>
                    {match.penaltyShootout.turn === 'home'
                      ? match.home.shortName
                      : match.away.shortName}
                  </strong>{' '}
                  · Pateador:{' '}
                  <strong>
                    {(match.penaltyShootout.turn === 'home'
                      ? match.penaltyShootout.homeTakers[
                          match.penaltyShootout.kickIndexHome %
                            Math.max(1, match.penaltyShootout.homeTakers.length)
                        ]
                      : match.penaltyShootout.awayTakers[
                          match.penaltyShootout.kickIndexAway %
                            Math.max(1, match.penaltyShootout.awayTakers.length)
                        ]
                    )?.name || 'Jugador'}
                  </strong>
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button variant="primary" size="md" onClick={handleStepPenalty}>
                    <span>Patear penal</span>
                  </Button>
                  <Button variant="secondary" size="md" onClick={handleResolvePenalties}>
                    <span>Resolver tanda</span>
                  </Button>
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <div className="dt-live__grid">
        <Card>
          <CardHeader>
            <CardTitle>Relato Minuto a Minuto</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="dt-feed">
              {reversedEvents.map((ev, i) => (
                <div key={`${ev.minute}-${i}`} className={`dt-feed__item is-${ev.type}`}>
                  <span className="dt-feed__min mono-num">{ev.minute}&apos;</span>
                  <span className="dt-feed__text">{ev.text}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="dt-live__sidebar">
          <Card>
            <CardHeader>
              <CardTitle>Estadísticas</CardTitle>
            </CardHeader>
            <CardBody>
              {[
                {
                  label: 'Posesión',
                  h: `${stats.homePossession}%`,
                  a: `${stats.awayPossession}%`,
                  pct: stats.homePossession,
                },
                {
                  label: 'Remates (al arco)',
                  h: `${stats.homeShots} (${stats.homeOnTarget})`,
                  a: `${stats.awayShots} (${stats.awayOnTarget})`,
                  pct:
                    stats.homeShots + stats.awayShots > 0
                      ? (stats.homeShots / (stats.homeShots + stats.awayShots)) * 100
                      : 50,
                },
                {
                  label: 'Goles esperados (xG)',
                  h: stats.homeXg.toFixed(2),
                  a: stats.awayXg.toFixed(2),
                  pct:
                    stats.homeXg + stats.awayXg > 0
                      ? (stats.homeXg / (stats.homeXg + stats.awayXg)) * 100
                      : 50,
                },
                {
                  label: 'Córners',
                  h: stats.homeCorners ?? 0,
                  a: stats.awayCorners ?? 0,
                  pct:
                    (stats.homeCorners || 0) + (stats.awayCorners || 0) > 0
                      ? ((stats.homeCorners || 0) /
                          ((stats.homeCorners || 0) + (stats.awayCorners || 0))) *
                        100
                      : 50,
                },
                {
                  label: 'Tarjetas (A / R)',
                  h: `${stats.homeYellow} / ${stats.homeRed}`,
                  a: `${stats.awayYellow} / ${stats.awayRed}`,
                  pct: 50,
                },
              ].map((row) => (
                <div key={row.label} className="dt-match-stat">
                  <div className="dt-match-stat__labels">
                    <span className="mono-num">{row.h}</span>
                    <strong>{row.label}</strong>
                    <span className="mono-num">{row.a}</span>
                  </div>
                  <div className="dt-match-stat__bar">
                    <div
                      className="dt-match-stat__fill"
                      style={{ width: `${Math.round(row.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          {userTeam && match.phase !== 'finished' && match.phase !== 'penalties' && (
            <Card>
              <CardHeader>
                <div className="dt-row-between">
                  <CardTitle>Dirección Técnica</CardTitle>
                  <Badge variant="gold">{userTeam.subsRemaining} cambios disp.</Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="dt-live-tactics dt-live-tactics--3">
                  <label className="dt-field">
                    <span className="dt-label">Formación</span>
                    <select
                      className="dt-select"
                      value={userTeam.tactics.formation}
                      onChange={(e) => handleChangeTactic('formation', e.target.value)}
                    >
                      {FORMATION_IDS.map((f) => (
                        <option key={f} value={f}>
                          {FORMATIONS[f].id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="dt-field">
                    <span className="dt-label">Mentalidad</span>
                    <select
                      className="dt-select"
                      value={userTeam.tactics.mentality}
                      onChange={(e) => handleChangeTactic('mentality', e.target.value)}
                    >
                      {Object.values(MENTALITIES).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="dt-field">
                    <span className="dt-label">Presión</span>
                    <select
                      className="dt-select"
                      value={userTeam.tactics.pressing}
                      onChange={(e) => handleChangeTactic('pressing', e.target.value)}
                    >
                      {Object.values(PRESSING_STYLES).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <h4 className="dt-subhead" style={{ marginTop: '4px' }}>
                  Tu 11 en Cancha (Fatiga y Nota)
                </h4>
                <div className="dt-live-xi">
                  {userTeam.starters.map((p) => {
                    const lastName = p.name.split(' ').slice(-1)[0];
                    const stam = Math.round(p.matchStamina);
                    return (
                      <div
                        key={p.id}
                        className={`dt-live-xi__row ${p.sentOff ? 'is-off' : ''} ${
                          p.injured ? 'is-injured' : ''
                        }`}
                      >
                        <span className="dt-live-xi__role mono-num">{p.slotRole}</span>
                        <span className="dt-live-xi__name">
                          {lastName}
                          {p.goals > 0 ? ` ⚽${p.goals > 1 ? p.goals : ''}` : ''}
                          {p.matchYellow === 1 ? ' 🟨' : ''}
                          {p.sentOff ? ' 🟥' : ''}
                          {p.injured ? ' 🩹' : ''}
                        </span>
                        <span
                          className={`dt-stam-pill mono-num ${
                            stam >= 78 ? 'is-high' : stam >= 58 ? 'is-mid' : 'is-low'
                          }`}
                        >
                          {stam}%
                        </span>
                        <span className="dt-live-xi__rating mono-num">
                          {(p.liveRating ?? 6.3).toFixed(1)}
                        </span>
                        {!p.sentOff && userTeam.subsRemaining > 0 && userTeam.bench.length > 0 && (
                          <button
                            type="button"
                            className={`dt-live-xi__sub-btn ${outId === p.id ? 'is-active' : ''}`}
                            onClick={() => setOutId(p.id)}
                            title="Seleccionar para sacar"
                          >
                            Sacar
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <Button
                    variant={match.autoSubsForUser ? 'felt' : 'secondary'}
                    size="sm"
                    fullWidth
                    onClick={handleToggleAutoSubs}
                  >
                    <ArrowLeftRight size={14} />
                    <span>
                      Cambios automáticos:{' '}
                      {match.autoSubsForUser ? 'Activados' : 'Desactivados'}
                    </span>
                  </Button>
                  <p className="dt-muted" style={{ fontSize: '0.75rem', marginTop: '4px' }}>
                    {match.autoSubsForUser
                      ? 'El asistente reemplazará lesionados y jugadores cansados desde el 58\'.'
                      : 'Activá esta opción si querés que el asistente haga los cambios por vos.'}
                  </p>
                </div>

                {userTeam.subsRemaining > 0 && userTeam.bench.length > 0 && (
                  <div className="dt-sub-box">
                    <label className="dt-field">
                      <span className="dt-label">Sale del campo</span>
                      <select
                        className="dt-select"
                        value={outId}
                        onChange={(e) => setOutId(e.target.value)}
                      >
                        <option value="">Elegir titular...</option>
                        {userTeam.starters
                          .filter((p) => !p.sentOff)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.slotRole} · {p.name} ({Math.round(p.matchStamina)}%)
                            </option>
                          ))}
                      </select>
                    </label>
                    <label className="dt-field">
                      <span className="dt-label">Entra al campo</span>
                      <select
                        className="dt-select"
                        value={inId}
                        onChange={(e) => setInId(e.target.value)}
                      >
                        <option value="">Elegir suplente...</option>
                        {userTeam.bench.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.role || POS_LABELS[p.pos]} · {p.name} (OVR {p.ovr})
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button
                      variant="felt"
                      size="sm"
                      fullWidth
                      disabled={!outId || !inId}
                      onClick={handleConfirmSub}
                    >
                      <ArrowLeftRight size={15} />
                      <span>Hacer cambio</span>
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {match.phase === 'finished' && otherRoundMatches.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Otros partidos de la fecha</CardTitle>
              </CardHeader>
              <CardBody>
                <ul className="dt-mini-results" role="list">
                  {otherRoundMatches.map((m) => (
                    <li key={m.id}>
                      <span>{m.homeName}</span>
                      <strong className="mono-num">
                        {m.homeGoals} - {m.awayGoals}
                      </strong>
                      <span>{m.awayName}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
