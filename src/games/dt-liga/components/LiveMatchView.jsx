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
import { MENTALITIES, POS_LABELS, PRESSING_STYLES } from '../engine/constants.js';
import {
  extractCompactStats,
  makeLiveSubstitution,
  setLiveAutoSubs,
  stepLiveMatch,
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
    if (!isPlaying || match.phase === 'finished' || match.phase === 'halftime') return undefined;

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
      if (next.phase !== 'finished') {
        stepLiveMatch(next, 120);
      }
      return next;
    });
    playWhistle();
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

        {match.penalties && (
          <div className="dt-live__penalties">
            Penales: {match.home.shortName} {match.penalties.home} - {match.penalties.away}{' '}
            {match.away.shortName}
          </div>
        )}

        <div className="dt-live__controls">
          {match.phase === 'halftime' ? (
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

          {userTeam && match.phase !== 'finished' && (
            <Card>
              <CardHeader>
                <div className="dt-row-between">
                  <CardTitle>Banco de Suplentes</CardTitle>
                  <Badge variant="gold">{userTeam.subsRemaining} cambios disp.</Badge>
                </div>
              </CardHeader>
              <CardBody>
                <div className="dt-live-tactics">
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
