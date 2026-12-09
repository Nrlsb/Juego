import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  FastForward,
  Globe,
  Layers,
  Play,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ClubCrest, CountryFlag } from './ClubCrest';
import {
  REGION_META,
  computeGroupStandings,
  computeLeaguePhaseStandings,
  getCountryRegion,
  getCupClubById,
  getCupCurrentStep,
  getCupDueRound,
  getTieWinnerId,
  isUserInCup,
} from '../engine/cupEngine.js';

function getFormatDescription(cup) {
  if (!cup || cup.formatVersion !== 2) {
    return 'Formato clásico de eliminación directa (16 clubes).';
  }
  if (cup.scope === 'national') {
    return 'Eliminación directa a partido único (16 clubes de 1ª y 2ª División).';
  }
  if (cup.format === 'league_phase_knockout') {
    const md = cup.leaguePhase?.totalMatchdays || 8;
    return `Fase de Liga (36 clubes · ${md} fechas) → Top 8 a Octavos, 9°–24° Playoffs I/V, Llaves I/V y Final Única.`;
  }
  if (cup.format === 'groups_knockout') {
    if (cup.region === 'conmebol' && (cup.key === 'continentalMain' || cup.key === 'conmebol_main')) {
      return 'Fase de Grupos (8×4 ida y vuelta) → Top 2 a Octavos (I/V), 3° baja a Sudamericana y Final Única.';
    }
    if (cup.region === 'conmebol') {
      return 'Fase de Grupos (8×4 ida y vuelta) → 1° a Octavos, 2° Playoff vs 3° Libertadores (I/V) y Final Única.';
    }
    return 'Fase de Grupos (8×4 a 1 rueda) → Top 2 a Octavos, Cuartos, Semis y Final a partido único.';
  }
  if (cup.format === 'knockout_two_leg') {
    return 'Eliminación directa desde 16avos a Ida y Vuelta, y Final a partido único.';
  }
  return 'Eliminación directa.';
}

function getWorldCupListForRegion(career, region, includeNationalIfLocal = false) {
  const userRegion = getCountryRegion(career?.countryCode, career?.continent);
  const items = [];

  if (region === 'local' || region === userRegion) {
    const cups = career?.cups || {};
    if (includeNationalIfLocal && cups.national) {
      items.push({ key: 'national', cup: cups.national, icon: Shield, badge: 'Nacional', isUserRegion: true });
    }
    if (cups.continentalMain) {
      items.push({ key: 'continentalMain', cup: cups.continentalMain, icon: Trophy, badge: 'Continental', isUserRegion: true });
    }
    if (cups.continentalSecondary) {
      items.push({ key: 'continentalSecondary', cup: cups.continentalSecondary, icon: Globe, badge: 'Continental', isUserRegion: true });
    }
    if (cups.continentalTertiary) {
      items.push({ key: 'continentalTertiary', cup: cups.continentalTertiary, icon: Layers, badge: 'Continental', isUserRegion: true });
    }
    return items;
  }

  const wc = career?.worldCups || {};
  const suffixes = [
    { suffix: 'main', icon: Trophy, badge: REGION_META[region]?.shortLabel || 'Top' },
    { suffix: 'secondary', icon: Globe, badge: REGION_META[region]?.shortLabel || '2ª' },
    { suffix: 'tertiary', icon: Layers, badge: REGION_META[region]?.shortLabel || '3ª' },
  ];
  for (const s of suffixes) {
    const k = `${region}_${s.suffix}`;
    if (wc[k]) {
      items.push({ key: k, cup: wc[k], icon: s.icon, badge: s.badge, isUserRegion: false });
    }
  }
  return items;
}

export function CupBracketView({
  career,
  onPlayCupMatch,
  onSimCupRound,
  onUpgradeCups,
  onInspectClub,
  worldOnly = false,
  defaultRegion = null,
}) {
  const userRegion = getCountryRegion(career?.countryCode, career?.continent);
  const regionOptions = useMemo(() => {
    if (worldOnly) {
      return [
        { id: 'uefa', label: 'Europa (UEFA)' },
        { id: 'conmebol', label: 'Sudamérica (CONMEBOL)' },
        { id: 'concacaf', label: 'Norteamérica (CONCACAF)' },
      ];
    }
    const others = ['uefa', 'conmebol', 'concacaf']
      .filter((r) => r !== userRegion)
      .map((r) => ({ id: r, label: REGION_META[r].label }));
    return [
      { id: 'local', label: `Tu Región (${REGION_META[userRegion]?.shortLabel || 'Local'})` },
      ...others,
    ];
  }, [worldOnly, userRegion]);

  const [selectedRegion, setSelectedRegion] = useState(
    () => defaultRegion || (worldOnly ? (userRegion === 'uefa' ? 'conmebol' : 'uefa') : 'local')
  );
  const [selectedCupKey, setSelectedCupKey] = useState(worldOnly ? '' : 'national');
  const [phaseTab, setPhaseTab] = useState('initial'); // 'initial' | 'knockout'
  const [selectedMatchday, setSelectedMatchday] = useState(0);

  const cupTabs = useMemo(
    () => getWorldCupListForRegion(career, selectedRegion, !worldOnly && selectedRegion === 'local'),
    [career, selectedRegion, worldOnly]
  );

  useEffect(() => {
    if (cupTabs.length === 0) return;
    if (!cupTabs.some((t) => t.key === selectedCupKey)) {
      setSelectedCupKey(cupTabs[0].key);
    }
  }, [cupTabs, selectedCupKey]);

  const activeEntry = cupTabs.find((t) => t.key === selectedCupKey) || cupTabs[0] || null;
  const activeCup = activeEntry?.cup || null;
  const isUserRegionCup = Boolean(activeEntry?.isUserRegion) && !worldOnly;

  const hasInitialPhase = Boolean(activeCup?.groupPhase || activeCup?.leaguePhase);
  const initialPhaseFinished = Boolean(
    activeCup?.groupPhase?.finished || activeCup?.leaguePhase?.finished
  );

  useEffect(() => {
    if (!activeCup) return;
    if (!hasInitialPhase) {
      setPhaseTab('knockout');
      return;
    }
    setPhaseTab(initialPhaseFinished ? 'knockout' : 'initial');
    const gp = activeCup.groupPhase;
    const lp = activeCup.leaguePhase;
    const played = gp ? gp.playedMatchdays : lp ? lp.playedMatchdays : 0;
    const total = gp ? gp.totalMatchdays : lp ? lp.totalMatchdays : 1;
    setSelectedMatchday(Math.min(Math.max(0, played > 0 ? played - 1 : 0), Math.max(0, total - 1)));
  }, [activeCup?.key, activeCup?.formatVersion, hasInitialPhase, initialPhaseFinished]);

  const groupStandingsList = useMemo(() => {
    if (!activeCup?.groupPhase) return [];
    return activeCup.groupPhase.groups.map((g) => ({
      group: g,
      rows: computeGroupStandings(g, activeCup.clubRegistry, career, activeCup),
    }));
  }, [activeCup, career]);

  const leagueStandings = useMemo(() => {
    if (!activeCup?.leaguePhase) return [];
    return computeLeaguePhaseStandings(activeCup, career);
  }, [activeCup, career]);

  if (!career?.cups) return null;

  const trophies = career.trophies || {};
  const showTertiaryTrophy =
    userRegion === 'uefa' || (trophies.continentalTertiary || 0) > 0;

  const currentStep = activeCup ? getCupCurrentStep(activeCup) : null;
  const dueRound = activeCup ? getCupDueRound(activeCup, career) : 999;
  const isDueNow = Boolean(
    isUserRegionCup &&
      activeCup &&
      !activeCup.finished &&
      currentStep &&
      (career.currentRound || 0) >= dueRound &&
      (currentStep.matches?.length || 0) > 0
  );
  const userCurrentMatch = isDueNow
    ? currentStep.matches.find(
        (m) => m && !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
      )
    : null;
  const userInCup = activeCup ? isUserInCup(activeCup, career.userClubId) : false;

  const isLegacyContinental =
    isUserRegionCup &&
    activeCup &&
    activeCup.scope !== 'national' &&
    (activeCup.formatVersion || 1) < 2 &&
    !activeCup.finished;

  const renderClubBadgeRow = (clubId, fallbackClub = null) => {
    const club = fallbackClub || getCupClubById(career, activeCup, clubId);
    const content = (
      <>
        <ClubCrest
          logo={club?.logo}
          colors={club?.colors}
          shortName={club?.shortName || '?'}
          size={20}
        />
        {club?.countryCode && (
          <CountryFlag code={club.countryCode} flag={club.countryFlag} size={13} />
        )}
        <span className="dt-cup-club-name">{club?.name || clubId}</span>
      </>
    );

    if (onInspectClub) {
      return (
        <button
          type="button"
          className="dt-link-btn dt-table-club"
          onClick={() => onInspectClub(clubId, club?.countryCode || null)}
        >
          {content}
        </button>
      );
    }

    return <span className="dt-table-club">{content}</span>;
  };

  return (
    <div className="dt-cups-layout">
      {!worldOnly && (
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
                {showTertiaryTrophy && (
                  <Badge variant="default">Cont. 3: {trophies.continentalTertiary || 0}</Badge>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>
      )}

      <div className="dt-cup-regions">
        <div className="dt-pill-group">
          {regionOptions.map((reg) => (
            <button
              key={reg.id}
              type="button"
              className={`dt-pill ${selectedRegion === reg.id ? 'is-active' : ''}`}
              onClick={() => setSelectedRegion(reg.id)}
            >
              <Globe size={14} />
              <span>{reg.label}</span>
            </button>
          ))}
        </div>
      </div>

      {cupTabs.length === 0 ? (
        <Card>
          <CardBody>
            <p className="dt-muted">
              Cargando las copas internacionales de esta región...
            </p>
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="dt-pill-group">
            {cupTabs.map(({ key, cup, icon: Icon, badge }) => (
              <button
                key={key}
                type="button"
                className={`dt-pill ${activeEntry?.key === key ? 'is-active' : ''}`}
                onClick={() => setSelectedCupKey(key)}
              >
                <Icon size={14} />
                <span>{cup.name}</span>
                <small>({badge})</small>
              </button>
            ))}
          </div>

          {isLegacyContinental && onUpgradeCups && (
            <div className="dt-cup-upgrade-banner">
              <div>
                <strong>Formato clásico detectado en esta partida guardada</strong>
                <p>
                  Podés actualizar ahora mismo tus copas continentales al formato completo real
                  (Fase de Grupos / Fase de Liga + llaves de Ida y Vuelta).
                </p>
              </div>
              <Button variant="primary" size="sm" onClick={onUpgradeCups}>
                <RefreshCw size={14} />
                <span>Actualizar al formato completo</span>
              </Button>
            </div>
          )}

          {activeCup && (
            <Card>
              <CardHeader>
                <div className="dt-row-between">
                  <div>
                    <CardTitle>{activeCup.name}</CardTitle>
                    <CardSubtitle>
                      {getFormatDescription(activeCup)}{' '}
                      {activeCup.finished
                        ? `· Campeón: ${activeCup.championName}`
                        : currentStep
                        ? `· Actual: ${currentStep.stageLabel}${
                            isUserRegionCup
                              ? ` (tras Fecha ${dueRound}, actual: ${career.currentRound})`
                              : ''
                          }`
                        : ''}
                    </CardSubtitle>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {isUserRegionCup && !activeCup.finished && !userInCup && (
                      <Badge variant="default">No clasificado esta temporada</Badge>
                    )}
                    {activeCup.finished ? (
                      <Badge variant="success">
                        <Award size={14} />
                        <span>Campeón: {activeCup.championName}</span>
                      </Badge>
                    ) : !isUserRegionCup ? (
                      <Badge variant="felt">
                        {currentStep ? `En curso · ${currentStep.stageLabel}` : 'En curso'}
                      </Badge>
                    ) : userCurrentMatch ? (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => onPlayCupMatch?.(activeEntry.key, userCurrentMatch)}
                        >
                          <Play size={15} />
                          <span>Jugar Tu Partido</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onSimCupRound?.(activeEntry.key)}
                        >
                          <FastForward size={15} />
                          <span>Simular Jornada</span>
                        </Button>
                      </>
                    ) : isDueNow ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onSimCupRound?.(activeEntry.key)}
                      >
                        <FastForward size={15} />
                        <span>Simular Jornada</span>
                      </Button>
                    ) : (
                      <Badge variant="warn">
                        {dueRound >= 999
                          ? 'Esperando cierre de grupos de Libertadores'
                          : `Se juega tras Fecha ${dueRound}`}
                      </Badge>
                    )}
                  </div>
                </div>

                {hasInitialPhase && (
                  <div className="dt-pill-group" style={{ marginTop: '12px' }}>
                    <button
                      type="button"
                      className={`dt-pill ${phaseTab === 'initial' ? 'is-active' : ''}`}
                      onClick={() => setPhaseTab('initial')}
                    >
                      <span>
                        {activeCup.leaguePhase
                          ? `Fase de Liga (${activeCup.leaguePhase.clubIds.length} clubes)`
                          : 'Fase de Grupos (8×4)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`dt-pill ${phaseTab === 'knockout' ? 'is-active' : ''}`}
                      onClick={() => setPhaseTab('knockout')}
                    >
                      <span>Fase Final (Llaves)</span>
                    </button>
                  </div>
                )}
              </CardHeader>

              <CardBody>
                {/* FORMATO LEGACY v1 */}
                {activeCup.formatVersion !== 2 && (
                  <div className="dt-cup-stages">
                    {(activeCup.stageNames || []).map((stageName, sIdx) => {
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
                )}

                {/* FORMATO V2: FASE DE GRUPOS */}
                {activeCup.formatVersion === 2 &&
                  activeCup.groupPhase &&
                  phaseTab === 'initial' && (
                    <div className="dt-cup-initial-wrap">
                      <div className="dt-cup-zone-legend">
                        {activeCup.region === 'conmebol' &&
                        (activeCup.key === 'continentalMain' ||
                          activeCup.key === 'conmebol_main') ? (
                          <>
                            <span className="dt-cup-legend-item is-up">1°–2° Octavos de Final</span>
                            <span className="dt-cup-legend-item is-playoff">
                              3° Baja a Playoff Sudamericana
                            </span>
                          </>
                        ) : activeCup.region === 'conmebol' ? (
                          <>
                            <span className="dt-cup-legend-item is-up">1° Octavos directo</span>
                            <span className="dt-cup-legend-item is-playoff">
                              2° Playoff vs 3° Libertadores
                            </span>
                          </>
                        ) : (
                          <span className="dt-cup-legend-item is-up">1°–2° Octavos de Final</span>
                        )}
                      </div>

                      <div className="dt-cup-groups-grid">
                        {groupStandingsList.map(({ group, rows }) => (
                          <div key={group.id} className="dt-cup-group-card">
                            <div className="dt-cup-group-card__head">
                              <strong>{group.name}</strong>
                              <span className="dt-muted">
                                {activeCup.groupPhase.playedMatchdays}/{activeCup.groupPhase.totalMatchdays} fechas
                              </span>
                            </div>
                            <table className="dt-table dt-table--compact">
                              <thead>
                                <tr>
                                  <th>#</th>
                                  <th>Club</th>
                                  <th>PJ</th>
                                  <th>G</th>
                                  <th>E</th>
                                  <th>P</th>
                                  <th>DG</th>
                                  <th>Pts</th>
                                </tr>
                              </thead>
                              <tbody>
                                {rows.map((r) => {
                                  const isMainLib =
                                    activeCup.region === 'conmebol' &&
                                    (activeCup.key === 'continentalMain' ||
                                      activeCup.key === 'conmebol_main');
                                  const isSud =
                                    activeCup.region === 'conmebol' && !isMainLib;
                                  const zoneClass = isSud
                                    ? r.pos === 1
                                      ? 'is-zone-up'
                                      : r.pos === 2
                                      ? 'is-zone-playoff'
                                      : ''
                                    : r.pos <= 2
                                    ? 'is-zone-up'
                                    : isMainLib && r.pos === 3
                                    ? 'is-zone-playoff'
                                    : '';

                                  return (
                                    <tr
                                      key={r.clubId}
                                      className={`${zoneClass} ${
                                        r.clubId === career.userClubId ? 'is-user' : ''
                                      }`}
                                    >
                                      <td className="mono-num">{r.pos}</td>
                                      <td>{renderClubBadgeRow(r.clubId, r)}</td>
                                      <td className="mono-num">{r.played}</td>
                                      <td className="mono-num">{r.won}</td>
                                      <td className="mono-num">{r.drawn}</td>
                                      <td className="mono-num">{r.lost}</td>
                                      <td className="mono-num">
                                        {r.gd > 0 ? `+${r.gd}` : r.gd}
                                      </td>
                                      <td className="mono-num">
                                        <strong>{r.pts}</strong>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>

                      <div className="dt-cup-matchday-section">
                        <div className="dt-cup-matchday-bar">
                          <strong>Partidos por Fecha</strong>
                          <div className="dt-pill-group">
                            {Array.from(
                              { length: activeCup.groupPhase.totalMatchdays },
                              (_, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  className={`dt-pill ${
                                    selectedMatchday === i ? 'is-active' : ''
                                  }`}
                                  onClick={() => setSelectedMatchday(i)}
                                >
                                  Fecha {i + 1}
                                  {activeCup.groupPhase.triggerRounds?.[i]
                                    ? ` (F${activeCup.groupPhase.triggerRounds[i]})`
                                    : ''}
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        <div className="dt-cup-matchday-grid">
                          {activeCup.groupPhase.groups.map((g) => {
                            const matches = g.matchdays?.[selectedMatchday] || [];
                            return (
                              <div key={g.id} className="dt-cup-md-group">
                                <span className="dt-cup-md-group__title">{g.name}</span>
                                {matches.map((m) => {
                                  const home = getCupClubById(career, activeCup, m.homeId);
                                  const away = getCupClubById(career, activeCup, m.awayId);
                                  const involvesUser =
                                    m.homeId === career.userClubId ||
                                    m.awayId === career.userClubId;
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
                                          size={18}
                                        />
                                        <span>{home?.shortName || m.homeId}</span>
                                      </div>
                                      <strong className="mono-num dt-cup-match__score">
                                        {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                                      </strong>
                                      <div className="dt-cup-match__team dt-cup-match__team--away">
                                        <span>{away?.shortName || m.awayId}</span>
                                        <ClubCrest
                                          logo={away?.logo}
                                          colors={away?.colors}
                                          shortName={away?.shortName}
                                          size={18}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                {/* FORMATO V2: FASE DE LIGA UEFA */}
                {activeCup.formatVersion === 2 &&
                  activeCup.leaguePhase &&
                  phaseTab === 'initial' && (
                    <div className="dt-cup-initial-wrap">
                      <div className="dt-cup-zone-legend">
                        <span className="dt-cup-legend-item is-up">
                          1°–8° Octavos de Final (directo)
                        </span>
                        <span className="dt-cup-legend-item is-playoff">
                          9°–24° Playoffs 16avos (I/V)
                        </span>
                        <span className="dt-cup-legend-item is-down">25°–36° Eliminados</span>
                      </div>

                      <div className="dt-table-wrap">
                        <table className="dt-table dt-table--compact">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Club</th>
                              <th>PJ</th>
                              <th>G</th>
                              <th>E</th>
                              <th>P</th>
                              <th>GF</th>
                              <th>GC</th>
                              <th>DG</th>
                              <th>Pts</th>
                              <th>Racha</th>
                            </tr>
                          </thead>
                          <tbody>
                            {leagueStandings.map((r) => {
                              const zoneClass =
                                r.pos <= 8
                                  ? 'is-zone-up'
                                  : r.pos <= 24
                                  ? 'is-zone-playoff'
                                  : 'is-zone-down';
                              return (
                                <tr
                                  key={r.clubId}
                                  className={`${zoneClass} ${
                                    r.clubId === career.userClubId ? 'is-user' : ''
                                  }`}
                                >
                                  <td className="mono-num">{r.pos}</td>
                                  <td>{renderClubBadgeRow(r.clubId, r)}</td>
                                  <td className="mono-num">{r.played}</td>
                                  <td className="mono-num">{r.won}</td>
                                  <td className="mono-num">{r.drawn}</td>
                                  <td className="mono-num">{r.lost}</td>
                                  <td className="mono-num">{r.gf}</td>
                                  <td className="mono-num">{r.ga}</td>
                                  <td className="mono-num">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                                  <td className="mono-num">
                                    <strong>{r.pts}</strong>
                                  </td>
                                  <td>
                                    <span className="dt-form-dots">
                                      {(r.form || []).map((f, i) => (
                                        <span key={i} className={`dt-form-dot is-${f}`}>
                                          {f}
                                        </span>
                                      ))}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="dt-cup-matchday-section">
                        <div className="dt-cup-matchday-bar">
                          <strong>
                            Jornadas de Fase de Liga ({activeCup.leaguePhase.playedMatchdays}/
                            {activeCup.leaguePhase.totalMatchdays})
                          </strong>
                          <div className="dt-pill-group">
                            {Array.from(
                              { length: activeCup.leaguePhase.totalMatchdays },
                              (_, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  className={`dt-pill ${
                                    selectedMatchday === i ? 'is-active' : ''
                                  }`}
                                  onClick={() => setSelectedMatchday(i)}
                                >
                                  Fecha {i + 1}
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        <div className="dt-cup-matchday-grid">
                          {(activeCup.leaguePhase.matchdays?.[selectedMatchday] || []).map((m) => {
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
                                    size={18}
                                  />
                                  {home?.countryCode && (
                                    <CountryFlag
                                      code={home.countryCode}
                                      flag={home.countryFlag}
                                      size={12}
                                    />
                                  )}
                                  <span>{home?.name || m.homeId}</span>
                                </div>
                                <strong className="mono-num dt-cup-match__score">
                                  {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                                </strong>
                                <div className="dt-cup-match__team dt-cup-match__team--away">
                                  <span>{away?.name || m.awayId}</span>
                                  {away?.countryCode && (
                                    <CountryFlag
                                      code={away.countryCode}
                                      flag={away.countryFlag}
                                      size={12}
                                    />
                                  )}
                                  <ClubCrest
                                    logo={away?.logo}
                                    colors={away?.colors}
                                    shortName={away?.shortName}
                                    size={18}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                {/* FORMATO V2: FASE ELIMINATORIA (LLAVES IDA/VUELTA O PARTIDO ÚNICO) */}
                {activeCup.formatVersion === 2 &&
                  (!hasInitialPhase || phaseTab === 'knockout') && (
                    <div className="dt-cup-stages">
                      {(activeCup.knockoutPhase?.stages || []).map((st) => {
                        const ties = st.ties || [];
                        const roundLabel = st.twoLegged
                          ? `F${st.triggerRounds?.[0]} / F${st.triggerRounds?.[1]}`
                          : `Fecha ${st.triggerRounds?.[0]}`;
                        return (
                          <div key={st.key} className="dt-cup-stage">
                            <div className="dt-cup-stage__head">
                              <h4>{st.name}</h4>
                              <span>{roundLabel}</span>
                            </div>
                            {ties.length === 0 ? (
                              <p className="dt-muted">A definir</p>
                            ) : (
                              <div className="dt-cup-matches">
                                {ties.map((tie) => {
                                  const teamA = getCupClubById(career, activeCup, tie.teamAId);
                                  const teamB = getCupClubById(career, activeCup, tie.teamBId);
                                  const involvesUser =
                                    tie.teamAId === career.userClubId ||
                                    tie.teamBId === career.userClubId;
                                  const winnerId = getTieWinnerId(tie);

                                  if (!st.twoLegged) {
                                    const m = tie.leg1;
                                    return (
                                      <div
                                        key={tie.id}
                                        className={`dt-cup-match ${involvesUser ? 'is-user' : ''}`}
                                      >
                                        <div className="dt-cup-match__team">
                                          <ClubCrest
                                            logo={teamA?.logo}
                                            colors={teamA?.colors}
                                            shortName={teamA?.shortName}
                                            size={22}
                                          />
                                          {teamA?.countryCode && (
                                            <CountryFlag
                                              code={teamA.countryCode}
                                              flag={teamA.countryFlag}
                                              size={12}
                                            />
                                          )}
                                          <span
                                            className={
                                              winnerId === tie.teamAId ? 'dt-cup-winner' : ''
                                            }
                                          >
                                            {teamA?.name || tie.teamAId}
                                          </span>
                                        </div>
                                        <strong className="mono-num dt-cup-match__score">
                                          {m?.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                                        </strong>
                                        <div className="dt-cup-match__team dt-cup-match__team--away">
                                          <span
                                            className={
                                              winnerId === tie.teamBId ? 'dt-cup-winner' : ''
                                            }
                                          >
                                            {teamB?.name || tie.teamBId}
                                          </span>
                                          {teamB?.countryCode && (
                                            <CountryFlag
                                              code={teamB.countryCode}
                                              flag={teamB.countryFlag}
                                              size={12}
                                            />
                                          )}
                                          <ClubCrest
                                            logo={teamB?.logo}
                                            colors={teamB?.colors}
                                            shortName={teamB?.shortName}
                                            size={22}
                                          />
                                        </div>
                                        {m?.penalties && (
                                          <small className="dt-cup-match__pen mono-num">
                                            Pen. {m.penalties.home}-{m.penalties.away}
                                          </small>
                                        )}
                                      </div>
                                    );
                                  }

                                  // Llave Ida y Vuelta
                                  const l1 = tie.leg1;
                                  const l2 = tie.leg2;
                                  const aggA =
                                    (l1?.played ? l1.awayGoals || 0 : 0) +
                                    (l2?.played ? l2.homeGoals || 0 : 0);
                                  const aggB =
                                    (l1?.played ? l1.homeGoals || 0 : 0) +
                                    (l2?.played ? l2.awayGoals || 0 : 0);
                                  const anyPlayed = Boolean(l1?.played || l2?.played);

                                  return (
                                    <div
                                      key={tie.id}
                                      className={`dt-cup-tie ${involvesUser ? 'is-user' : ''}`}
                                    >
                                      <div className="dt-cup-tie__main">
                                        <div className="dt-cup-match__team">
                                          <ClubCrest
                                            logo={teamA?.logo}
                                            colors={teamA?.colors}
                                            shortName={teamA?.shortName}
                                            size={20}
                                          />
                                          {teamA?.countryCode && (
                                            <CountryFlag
                                              code={teamA.countryCode}
                                              flag={teamA.countryFlag}
                                              size={12}
                                            />
                                          )}
                                          <span
                                            className={
                                              winnerId === tie.teamAId ? 'dt-cup-winner' : ''
                                            }
                                          >
                                            {teamA?.name || tie.teamAId}
                                          </span>
                                        </div>
                                        <strong className="mono-num dt-cup-match__score">
                                          {anyPlayed ? `${aggA} - ${aggB}` : 'vs'}
                                        </strong>
                                        <div className="dt-cup-match__team dt-cup-match__team--away">
                                          <span
                                            className={
                                              winnerId === tie.teamBId ? 'dt-cup-winner' : ''
                                            }
                                          >
                                            {teamB?.name || tie.teamBId}
                                          </span>
                                          {teamB?.countryCode && (
                                            <CountryFlag
                                              code={teamB.countryCode}
                                              flag={teamB.countryFlag}
                                              size={12}
                                            />
                                          )}
                                          <ClubCrest
                                            logo={teamB?.logo}
                                            colors={teamB?.colors}
                                            shortName={teamB?.shortName}
                                            size={20}
                                          />
                                        </div>
                                      </div>

                                      <div className="dt-cup-tie__legs mono-num">
                                        <span>
                                          Ida ({teamB?.shortName} L):{' '}
                                          {l1?.played ? `${l1.homeGoals}-${l1.awayGoals}` : '-'}
                                        </span>
                                        <span>
                                          Vuelta ({teamA?.shortName} L):{' '}
                                          {l2?.played ? `${l2.homeGoals}-${l2.awayGoals}` : '-'}
                                        </span>
                                        {l2?.penalties && (
                                          <span>
                                            Pen: {l2.penalties.home}-{l2.penalties.away}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
              </CardBody>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
