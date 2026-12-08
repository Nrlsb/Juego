import { useState } from 'react';
import { Award, FastForward, Globe, Play, Shield, Trophy } from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ClubCrest } from './ClubCrest';
import { getCupClubById } from '../engine/cupEngine.js';

export function CupBracketView({ career, onPlayCupMatch, onSimCupRound }) {
  const [selectedCupKey, setSelectedCupKey] = useState('national');
  const cups = career?.cups;
  if (!cups) return null;

  const cupTabs = [
    { key: 'national', cup: cups.national, icon: Shield, badge: 'Nacional' },
    { key: 'continentalMain', cup: cups.continentalMain, icon: Trophy, badge: 'Continental' },
    { key: 'continentalSecondary', cup: cups.continentalSecondary, icon: Globe, badge: 'Continental' },
  ].filter((t) => Boolean(t.cup));

  const activeCup = cups[selectedCupKey] || cupTabs[0]?.cup;
  if (!activeCup) return null;

  const trophies = career.trophies || {};
  const dueRound = activeCup.triggerRounds?.[activeCup.stageIndex] ?? 999;
  const isDueNow = !activeCup.finished && career.currentRound >= dueRound;
  const currentStageMatches = activeCup.rounds?.[activeCup.stageIndex] || [];
  const userCurrentMatch = isDueNow
    ? currentStageMatches.find(
        (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
      )
    : null;

  const userInCup = activeCup.rounds?.[0]?.some(
    (m) => m.homeId === career.userClubId || m.awayId === career.userClubId
  );

  return (
    <div className="dt-cups-layout">
      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Palmarés del DT ({career.managerName})</CardTitle>
              <CardSubtitle>Títulos conseguidos a lo largo de tu carrera.</CardSubtitle>
            </div>
            <div className="dt-trophy-strip">
              <Badge variant="gold">1ª Div: {trophies.league || 0}</Badge>
              <Badge variant="felt">2ª Div: {trophies.tier2 || 0}</Badge>
              <Badge variant="success">Copa Nac.: {trophies.nationalCup || 0}</Badge>
              <Badge variant="gold">Cont. Top: {trophies.continentalMain || 0}</Badge>
              <Badge variant="default">Cont. 2: {trophies.continentalSecondary || 0}</Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="dt-pill-group">
        {cupTabs.map(({ key, cup, icon: Icon, badge }) => (
          <button
            key={key}
            type="button"
            className={`dt-pill ${selectedCupKey === key ? 'is-active' : ''}`}
            onClick={() => setSelectedCupKey(key)}
          >
            <Icon size={14} />
            <span>{cup.name}</span>
            <small>({badge})</small>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>{activeCup.name}</CardTitle>
              <CardSubtitle>
                {activeCup.finished
                  ? `Campeón: ${activeCup.championName}`
                  : `Ronda actual: ${activeCup.stageNames[activeCup.stageIndex]} · Se habilita tras Fecha ${dueRound} (actual: ${career.currentRound})`}
              </CardSubtitle>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!activeCup.finished && !userInCup && (
                <Badge variant="default">No clasificado esta temporada</Badge>
              )}
              {activeCup.finished ? (
                <Badge variant="success">
                  <Award size={14} />
                  <span>Campeón: {activeCup.championName}</span>
                </Badge>
              ) : userCurrentMatch ? (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onPlayCupMatch(selectedCupKey, userCurrentMatch)}
                  >
                    <Play size={15} />
                    <span>Jugar Tu Partido</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onSimCupRound(selectedCupKey)}
                  >
                    <FastForward size={15} />
                    <span>Simular Ronda</span>
                  </Button>
                </>
              ) : isDueNow ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onSimCupRound(selectedCupKey)}
                >
                  <FastForward size={15} />
                  <span>Simular Ronda</span>
                </Button>
              ) : (
                <Badge variant="warn">Se juega tras Fecha {dueRound}</Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardBody>
          <div className="dt-cup-stages">
            {activeCup.stageNames.map((stageName, sIdx) => {
              const matches = activeCup.rounds?.[sIdx] || [];
              return (
                <div key={stageName} className="dt-cup-stage">
                  <div className="dt-cup-stage__head">
                    <h4>{stageName}</h4>
                    <span>Fecha {activeCup.triggerRounds?.[sIdx]}</span>
                  </div>
                  {matches.length === 0 ? (
                    <p className="dt-muted">A definir</p>
                  ) : (
                    <div className="dt-cup-matches">
                      {matches.map((m) => {
                        const home = getCupClubById(career, activeCup, m.homeId);
                        const away = getCupClubById(career, activeCup, m.awayId);
                        const involvesUser =
                          m.homeId === career.userClubId || m.awayId === career.userClubId;
                        return (
                          <div
                            key={m.id}
                            className={`dt-cup-match ${involvesUser ? 'is-user' : ''}`}
                          >
                            <div className="dt-cup-match__team">
                              <ClubCrest
                                logo={home?.logo}
                                colors={home?.colors}
                                shortName={home?.shortName}
                                size={22}
                              />
                              <span>{home?.name || m.homeId}</span>
                            </div>
                            <strong className="mono-num dt-cup-match__score">
                              {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                            </strong>
                            <div className="dt-cup-match__team dt-cup-match__team--away">
                              <span>{away?.name || m.awayId}</span>
                              <ClubCrest
                                logo={away?.logo}
                                colors={away?.colors}
                                shortName={away?.shortName}
                                size={22}
                              />
                            </div>
                            {m.penalties && (
                              <small className="dt-cup-match__pen mono-num">
                                Pen. {m.penalties.home}-{m.penalties.away}
                              </small>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
