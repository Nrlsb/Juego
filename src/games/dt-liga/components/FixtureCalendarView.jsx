import { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Flame, Shield } from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ClubCrest } from './ClubCrest';
import { getMatchDerbyInfo } from '../engine/careerExtrasEngine.js';
import { getCupClubById } from '../engine/cupEngine.js';

export function FixtureCalendarView({ career, viewedDivision }) {
  const [mode, setMode] = useState('mine'); // 'mine' | 'round'
  const totalRounds = viewedDivision?.fixtures?.length || 1;
  const defaultRoundIdx = Math.min(Math.max(0, career.currentRound || 0), totalRounds - 1);
  const [roundIdx, setRoundIdx] = useState(defaultRoundIdx);

  const userDiv = career.userTier === 1 ? career.tier1 : career.tier2;
  const userClubMap = useMemo(
    () => new Map((userDiv?.clubs || []).map((c) => [c.id, c])),
    [userDiv]
  );
  const viewedClubMap = useMemo(
    () => new Map((viewedDivision?.clubs || []).map((c) => [c.id, c])),
    [viewedDivision]
  );

  const myLeagueSchedule = useMemo(() => {
    if (!userDiv?.fixtures) return [];
    const rows = [];
    userDiv.fixtures.forEach((matches, rIdx) => {
      const m = matches.find(
        (f) => f.homeId === career.userClubId || f.awayId === career.userClubId
      );
      if (!m) return;
      const isHome = m.homeId === career.userClubId;
      const oppId = isHome ? m.awayId : m.homeId;
      const homeClub = userClubMap.get(m.homeId);
      const awayClub = userClubMap.get(m.awayId);
      const oppClub = userClubMap.get(oppId);
      const derbyInfo = getMatchDerbyInfo(career.countryCode, homeClub, awayClub);

      let outcome = null;
      if (m.played) {
        const gf = isHome ? m.homeGoals : m.awayGoals;
        const ga = isHome ? m.awayGoals : m.homeGoals;
        outcome = gf > ga ? 'G' : gf < ga ? 'P' : 'E';
      }

      rows.push({
        round: rIdx + 1,
        roundIdx: rIdx,
        fixture: m,
        isHome,
        oppClub,
        derbyInfo,
        outcome,
        isNext: rIdx === career.currentRound && !m.played,
      });
    });
    return rows;
  }, [userDiv, career.userClubId, career.currentRound, career.countryCode, userClubMap]);

  const myCupFixtures = useMemo(() => {
    if (!career.cups) return [];
    const items = [];
    for (const cupKey of ['national', 'continentalMain', 'continentalSecondary']) {
      const cup = career.cups[cupKey];
      if (!cup) continue;
      (cup.rounds || []).forEach((matches, sIdx) => {
        const m = (matches || []).find(
          (f) => f.homeId === career.userClubId || f.awayId === career.userClubId
        );
        if (!m) return;
        const isHome = m.homeId === career.userClubId;
        const opp = getCupClubById(career, cup, isHome ? m.awayId : m.homeId);
        items.push({
          id: `${cupKey}-${m.id}`,
          cupName: cup.name,
          stageLabel: cup.stageNames?.[sIdx] || 'Eliminatoria',
          dueRound: (cup.triggerRounds?.[sIdx] ?? 0) + 1,
          isHome,
          opp,
          match: m,
        });
      });
    }
    return items;
  }, [career]);

  const currentRoundMatches = viewedDivision?.fixtures?.[roundIdx] || [];

  return (
    <div className="dt-fixture-wrap">
      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Calendario y Fixture</CardTitle>
              <CardSubtitle>
                Consultá tus próximos cruces, clásicos y resultados fecha por fecha.
              </CardSubtitle>
            </div>
            <div className="dt-pill-group">
              <button
                type="button"
                className={`dt-pill ${mode === 'mine' ? 'is-active' : ''}`}
                onClick={() => setMode('mine')}
              >
                <Calendar size={14} />
                <span>Mi Calendario</span>
              </button>
              <button
                type="button"
                className={`dt-pill ${mode === 'round' ? 'is-active' : ''}`}
                onClick={() => setMode('round')}
              >
                <Shield size={14} />
                <span>Jornada ({viewedDivision?.name})</span>
              </button>
            </div>
          </div>
        </CardHeader>

        <CardBody>
          {mode === 'mine' ? (
            <div className="dt-calendar-cols">
              <div>
                <h4 className="dt-subhead">Partidos de Liga ({userDiv?.name})</h4>
                <div className="dt-fixture-list">
                  {myLeagueSchedule.map((row) => (
                    <div
                      key={row.fixture.id}
                      className={`dt-fixture-row ${row.isNext ? 'is-next' : ''} ${
                        row.derbyInfo?.isHistorical ? 'is-derby' : ''
                      }`}
                    >
                      <span className="dt-fixture-round mono-num">F{row.round}</span>
                      <Badge variant={row.isHome ? 'felt' : 'default'}>
                        {row.isHome ? 'Local' : 'Visit.'}
                      </Badge>
                      <div className="dt-fixture-opp">
                        <ClubCrest
                          logo={row.oppClub?.logo}
                          colors={row.oppClub?.colors}
                          shortName={row.oppClub?.shortName || '?'}
                          size={22}
                        />
                        <strong>{row.oppClub?.name || 'Rival'}</strong>
                        {row.derbyInfo?.isHistorical && (
                          <Badge variant="gold">
                            <Flame size={11} />
                            <span>{row.derbyInfo.label}</span>
                          </Badge>
                        )}
                      </div>
                      <div className="dt-fixture-res">
                        {row.fixture.played ? (
                          <>
                            <span className="mono-num">
                              {row.fixture.homeGoals} - {row.fixture.awayGoals}
                            </span>
                            <span className={`dt-form-dot is-${row.outcome}`}>
                              {row.outcome}
                            </span>
                          </>
                        ) : row.isNext ? (
                          <Badge variant="gold">Próximo</Badge>
                        ) : (
                          <span className="dt-muted">Pendiente</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="dt-subhead">Copas de la Temporada</h4>
                {myCupFixtures.length === 0 ? (
                  <p className="dt-muted">Tu club no tiene cruces de copa registrados todavía.</p>
                ) : (
                  <div className="dt-fixture-list">
                    {myCupFixtures.map((c) => (
                      <div key={c.id} className="dt-fixture-row">
                        <div>
                          <strong>{c.cupName}</strong>
                          <div className="dt-muted" style={{ fontSize: '0.78rem' }}>
                            {c.stageLabel} · Post Fecha {c.dueRound} ·{' '}
                            {c.isHome ? 'Local' : 'Visitante'}
                          </div>
                        </div>
                        <div className="dt-fixture-opp">
                          <ClubCrest
                            logo={c.opp?.logo}
                            colors={c.opp?.colors}
                            shortName={c.opp?.shortName || '?'}
                            size={22}
                          />
                          <span>{c.opp?.name || 'Rival'}</span>
                        </div>
                        <div className="dt-fixture-res">
                          {c.match.played ? (
                            <span className="mono-num">
                              {c.match.homeGoals}-{c.match.awayGoals}
                              {c.match.penalties
                                ? ` (${c.match.penalties.home}-${c.match.penalties.away}p)`
                                : ''}
                            </span>
                          ) : (
                            <Badge variant="warn">Por jugar</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="dt-round-nav">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={roundIdx <= 0}
                  onClick={() => setRoundIdx((r) => Math.max(0, r - 1))}
                >
                  <ChevronLeft size={16} />
                  <span>Anterior</span>
                </Button>
                <strong className="mono-num">
                  Fecha {roundIdx + 1} de {totalRounds}
                </strong>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={roundIdx >= totalRounds - 1}
                  onClick={() => setRoundIdx((r) => Math.min(totalRounds - 1, r + 1))}
                >
                  <span>Siguiente</span>
                  <ChevronRight size={16} />
                </Button>
              </div>

              <div className="dt-round-matches-grid">
                {currentRoundMatches.map((m) => {
                  const home = viewedClubMap.get(m.homeId);
                  const away = viewedClubMap.get(m.awayId);
                  const isUserMatch =
                    m.homeId === career.userClubId || m.awayId === career.userClubId;
                  return (
                    <div
                      key={m.id}
                      className={`dt-round-match-card ${isUserMatch ? 'is-user' : ''}`}
                    >
                      <div className="dt-round-match-card__teams">
                        <span className="dt-table-club">
                          <ClubCrest
                            logo={home?.logo}
                            colors={home?.colors}
                            shortName={home?.shortName || '?'}
                            size={22}
                          />
                          <strong>{home?.name || m.homeId}</strong>
                        </span>
                        <span className="dt-round-match-card__score mono-num">
                          {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                        </span>
                        <span className="dt-table-club">
                          <ClubCrest
                            logo={away?.logo}
                            colors={away?.colors}
                            shortName={away?.shortName || '?'}
                            size={22}
                          />
                          <strong>{away?.name || m.awayId}</strong>
                        </span>
                      </div>
                      {m.played && m.events?.length > 0 && (
                        <div className="dt-round-match-card__events">
                          {m.events
                            .filter((e) => e.type === 'goal' || e.type === 'red')
                            .slice(0, 4)
                            .map((ev, i) => (
                              <span key={i}>
                                {ev.minute}&apos; {ev.type === 'red' ? '🟥' : '⚽'}{' '}
                                {ev.text.split('!')[0]}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
