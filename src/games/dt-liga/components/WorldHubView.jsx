import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Globe,
  Search,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { ClubCrest, CountryFlag } from './ClubCrest';
import { CupBracketView } from './CupBracketView';
import { ROLE_META } from '../engine/constants.js';
import { computeLeaders, computeStandings } from '../engine/leagueEngine.js';
import {
  computeWorldClubRanking,
  getWorldLeagueLeaders,
  getWorldLeagueStandings,
} from '../engine/worldEngine.js';

const FEATURED_LEAGUE_ORDER = ['eng', 'esp', 'ita', 'ger', 'fra', 'bra', 'arg', 'mex'];

export function WorldHubView({
  career,
  initialSubTab = 'leagues',
  onSubTabChange,
  isLoadingWorld = false,
  onInspectClub,
}) {
  const [subTab, setSubTab] = useState(initialSubTab);
  const [continentFilter, setContinentFilter] = useState('all'); // 'all' | 'america' | 'europe'
  const [selectedCountryCode, setSelectedCountryCode] = useState('');

  // Ranking filters
  const [rankScope, setRankScope] = useState('all'); // 'all' | 'america' | 'europe' | <countryCode>
  const [rankSortBy, setRankSortBy] = useState('points'); // 'points' | 'ovr' | 'value' | 'prestige' | 'titles'
  const [rankSearch, setRankSearch] = useState('');
  const [showAllRanking, setShowAllRanking] = useState(false);

  // Transfers filters
  const [transferSeason, setTransferSeason] = useState('all');
  const [transferScope, setTransferScope] = useState('all'); // 'all' | 'local' | 'world' | 'user'
  const [transferCountry, setTransferCountry] = useState('all');
  const [transferSort, setTransferSort] = useState('recent'); // 'recent' | 'fee' | 'ovr'
  const [transferSearch, setTransferSearch] = useState('');

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleSubTab = (next) => {
    setSubTab(next);
    if (onSubTabChange) onSubTabChange(next);
  };

  // Lista unificada de ligas (1ª división del país del usuario + 12 ligas del mundo)
  const allLeaguesList = useMemo(() => {
    if (!career) return [];
    const worldLeagues = Object.values(career.world?.leagues || {}).map((lg) => ({
      ...lg,
      isLocal: false,
    }));

    const localDiv = career.tier1;
    const localPlayedRounds = Math.min(
      localDiv?.fixtures?.length || 0,
      career.currentRound || 0
    );
    const localLeague = localDiv
      ? {
          countryCode: career.countryCode,
          countryName: career.countryName,
          countryFlag: career.countryFlag,
          continent: career.continent,
          leagueName: localDiv.name,
          continentalSpots: localDiv.continentalSpots || 4,
          relegationDirect: localDiv.relegationDirect || 2,
          totalRounds: localDiv.fixtures?.length || 0,
          playedRounds: localPlayedRounds,
          clubs: localDiv.clubs,
          isLocal: true,
        }
      : null;

    const combined = localLeague ? [localLeague, ...worldLeagues] : worldLeagues;
    return combined.sort((a, b) => {
      if (a.isLocal !== b.isLocal) return a.isLocal ? 1 : -1;
      const idxA = FEATURED_LEAGUE_ORDER.indexOf(a.countryCode);
      const idxB = FEATURED_LEAGUE_ORDER.indexOf(b.countryCode);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.countryName.localeCompare(b.countryName);
    });
  }, [career]);

  const filteredLeagues = useMemo(() => {
    if (continentFilter === 'all') return allLeaguesList;
    return allLeaguesList.filter((lg) => lg.continent === continentFilter);
  }, [allLeaguesList, continentFilter]);

  useEffect(() => {
    if (filteredLeagues.length === 0) return;
    const exists = filteredLeagues.some((lg) => lg.countryCode === selectedCountryCode);
    if (!exists) {
      const preferred =
        filteredLeagues.find((lg) => !lg.isLocal) || filteredLeagues[0];
      setSelectedCountryCode(preferred.countryCode);
    }
  }, [filteredLeagues, selectedCountryCode]);

  const activeLeague = useMemo(
    () =>
      filteredLeagues.find((lg) => lg.countryCode === selectedCountryCode) ||
      filteredLeagues[0] ||
      null,
    [filteredLeagues, selectedCountryCode]
  );

  const activeLeagueStandings = useMemo(() => {
    if (!activeLeague) return [];
    if (activeLeague.isLocal) {
      return computeStandings(career.tier1.clubs, career.tier1.fixtures);
    }
    return getWorldLeagueStandings(activeLeague);
  }, [activeLeague, career]);

  const activeLeagueLeaders = useMemo(() => {
    if (!activeLeague) return { scorers: [], assisters: [] };
    if (activeLeague.isLocal) {
      return computeLeaders(career.tier1.clubs);
    }
    return getWorldLeagueLeaders(activeLeague);
  }, [activeLeague, career]);

  const activeLeagueLastResults = useMemo(() => {
    if (!activeLeague) return [];
    if (!activeLeague.isLocal) return activeLeague.lastRoundResults || [];
    const lastIdx = Math.max(0, (career.currentRound || 1) - 1);
    const matches = career.tier1?.fixtures?.[lastIdx] || [];
    const clubMap = new Map((career.tier1?.clubs || []).map((c) => [c.id, c]));
    return matches
      .filter((m) => m.played)
      .map((m) => {
        const h = clubMap.get(m.homeId);
        const a = clubMap.get(m.awayId);
        return {
          homeId: m.homeId,
          awayId: m.awayId,
          homeName: h?.name || m.homeId,
          awayName: a?.name || m.awayId,
          homeShort: h?.shortName || m.homeId,
          awayShort: a?.shortName || m.awayId,
          homeGoals: m.homeGoals,
          awayGoals: m.awayGoals,
        };
      });
  }, [activeLeague, career]);

  const leagueLeadersStrip = useMemo(() => {
    return allLeaguesList.slice(0, 8).map((lg) => {
      const table = lg.isLocal
        ? computeStandings(career.tier1.clubs, career.tier1.fixtures)
        : getWorldLeagueStandings(lg);
      return {
        countryCode: lg.countryCode,
        countryFlag: lg.countryFlag,
        countryName: lg.countryName,
        leagueName: lg.leagueName,
        leader: table[0] || null,
        isLocal: lg.isLocal,
      };
    });
  }, [allLeaguesList, career]);

  // Ranking Mundial de Clubes
  const fullRanking = useMemo(() => computeWorldClubRanking(career), [career]);
  const userRankingRow = useMemo(
    () => fullRanking.find((r) => r.isUser) || null,
    [fullRanking]
  );

  const filteredRanking = useMemo(() => {
    const q = rankSearch.trim().toLowerCase();
    const filtered = fullRanking.filter((item) => {
      if (rankScope === 'america' && item.continent !== 'america') return false;
      if (rankScope === 'europe' && item.continent !== 'europe') return false;
      if (
        rankScope !== 'all' &&
        rankScope !== 'america' &&
        rankScope !== 'europe' &&
        item.countryCode !== rankScope
      ) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.leagueName.toLowerCase().includes(q) &&
        !item.countryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (rankSortBy === 'ovr') return b.ovr - a.ovr || b.rankingPoints - a.rankingPoints;
      if (rankSortBy === 'value') return b.squadValue - a.squadValue || b.ovr - a.ovr;
      if (rankSortBy === 'prestige') return b.prestige - a.prestige || b.ovr - a.ovr;
      if (rankSortBy === 'titles') return b.titles - a.titles || b.rankingPoints - a.rankingPoints;
      return b.rankingPoints - a.rankingPoints || b.ovr - a.ovr;
    });

    return sorted;
  }, [fullRanking, rankScope, rankSortBy, rankSearch]);

  const visibleRanking = showAllRanking ? filteredRanking : filteredRanking.slice(0, 60);

  // Tablero de Fichajes
  const allTransfers = useMemo(() => career?.transfers || [], [career]);

  const transferSeasons = useMemo(() => {
    const set = new Set(allTransfers.map((t) => t.seasonYear).filter(Boolean));
    return Array.from(set).sort((a, b) => b - a);
  }, [allTransfers]);

  const filteredTransfers = useMemo(() => {
    const q = transferSearch.trim().toLowerCase();
    const list = allTransfers.filter((tr) => {
      if (transferSeason !== 'all' && String(tr.seasonYear) !== String(transferSeason)) {
        return false;
      }
      if (transferScope === 'local' && tr.type !== 'ai_local' && tr.fromCountryCode !== career.countryCode && tr.toCountryCode !== career.countryCode) {
        return false;
      }
      if (transferScope === 'world' && tr.type !== 'ai_world') {
        return false;
      }
      if (transferScope === 'user' && !tr.isUserInvolved) {
        return false;
      }
      if (
        transferCountry !== 'all' &&
        tr.fromCountryCode !== transferCountry &&
        tr.toCountryCode !== transferCountry
      ) {
        return false;
      }
      if (q) {
        const matchPlayer = (tr.playerName || '').toLowerCase().includes(q);
        const matchFrom = (tr.fromClubName || '').toLowerCase().includes(q);
        const matchTo = (tr.toClubName || '').toLowerCase().includes(q);
        if (!matchPlayer && !matchFrom && !matchTo) return false;
      }
      return true;
    });

    if (transferSort === 'fee') {
      return [...list].sort((a, b) => (b.fee || 0) - (a.fee || 0) || (b.playerOvr || 0) - (a.playerOvr || 0));
    }
    if (transferSort === 'ovr') {
      return [...list].sort((a, b) => (b.playerOvr || 0) - (a.playerOvr || 0) || (b.fee || 0) - (a.fee || 0));
    }
    return list;
  }, [allTransfers, transferSeason, transferScope, transferCountry, transferSort, transferSearch, career?.countryCode]);

  const transferStats = useMemo(() => {
    const totalVolume = filteredTransfers.reduce((acc, t) => acc + (t.fee || 0), 0);
    const topTransfer = [...filteredTransfers].sort((a, b) => (b.fee || 0) - (a.fee || 0))[0] || null;
    return {
      count: filteredTransfers.length,
      totalVolume: Math.round(totalVolume * 10) / 10,
      topTransfer,
    };
  }, [filteredTransfers]);

  return (
    <div className="dt-world-layout">
      <Card>
        <CardHeader>
          <div className="dt-row-between">
            <div>
              <CardTitle>Panorama del Fútbol Mundial</CardTitle>
              <CardSubtitle>
                Seguí el desarrollo de las 13 ligas, el ranking global de clubes y todos los pases de la IA y propios.
              </CardSubtitle>
            </div>
            <div className="dt-pill-group">
              <button
                type="button"
                className={`dt-pill ${subTab === 'leagues' ? 'is-active' : ''}`}
                onClick={() => handleSubTab('leagues')}
              >
                <Globe size={14} />
                <span>Otras Ligas ({allLeaguesList.length})</span>
              </button>
              <button
                type="button"
                className={`dt-pill ${subTab === 'cups' ? 'is-active' : ''}`}
                onClick={() => handleSubTab('cups')}
              >
                <Trophy size={14} />
                <span>Copas del Mundo</span>
              </button>
              <button
                type="button"
                className={`dt-pill ${subTab === 'ranking' ? 'is-active' : ''}`}
                onClick={() => handleSubTab('ranking')}
              >
                <BarChart3 size={14} />
                <span>Ranking de Clubes</span>
              </button>
              <button
                type="button"
                className={`dt-pill ${subTab === 'transfers' ? 'is-active' : ''}`}
                onClick={() => handleSubTab('transfers')}
              >
                <ArrowLeftRight size={14} />
                <span>Tablero de Fichajes ({allTransfers.length})</span>
              </button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {isLoadingWorld && (
        <Card>
          <CardBody>
            <p className="dt-muted">Cargando y sincronizando ligas del mundo...</p>
          </CardBody>
        </Card>
      )}

      {!isLoadingWorld && subTab === 'leagues' && (
        <div className="dt-world-layout">
          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Punteros del Mundo</CardTitle>
                  <CardSubtitle>Tocá cualquier liga para ver su tabla completa, resultados y goleadores.</CardSubtitle>
                </div>
                <div className="dt-pill-group">
                  {[
                    { id: 'all', label: 'Todos' },
                    { id: 'america', label: 'América' },
                    { id: 'europe', label: 'Europa' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`dt-pill ${continentFilter === c.id ? 'is-active' : ''}`}
                      onClick={() => setContinentFilter(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-world-leaders-strip">
                {leagueLeadersStrip.map((item) => (
                  <button
                    key={item.countryCode}
                    type="button"
                    className={`dt-world-leader-card ${
                      activeLeague?.countryCode === item.countryCode ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      setContinentFilter('all');
                      setSelectedCountryCode(item.countryCode);
                    }}
                  >
                    <div className="dt-world-leader-card__top">
                      <span className="dt-inline-flag">
                        <CountryFlag code={item.countryCode} flag={item.countryFlag} size={16} />
                        <strong>{item.leagueName}</strong>
                      </span>
                      {item.isLocal && <Badge variant="gold">Tu país</Badge>}
                    </div>
                    {item.leader ? (
                      <div className="dt-world-leader-card__club">
                        <ClubCrest
                          logo={item.leader.logo}
                          colors={item.leader.colors}
                          shortName={item.leader.shortName}
                          size={22}
                        />
                        <span>{item.leader.name}</span>
                        <strong className="mono-num">{item.leader.pts} pts</strong>
                      </div>
                    ) : (
                      <span className="dt-muted">Sin datos</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="dt-world-country-bar">
                {filteredLeagues.map((lg) => (
                  <button
                    key={lg.countryCode}
                    type="button"
                    className={`dt-world-country-pill ${
                      activeLeague?.countryCode === lg.countryCode ? 'is-active' : ''
                    }`}
                    onClick={() => setSelectedCountryCode(lg.countryCode)}
                  >
                    <CountryFlag code={lg.countryCode} flag={lg.countryFlag} size={16} />
                    <span>{lg.countryName}</span>
                  </button>
                ))}
              </div>
            </CardBody>
          </Card>

          {activeLeague && (
            <>
              <Card>
                <CardHeader>
                  <div className="dt-row-between">
                    <div>
                      <CardTitle className="dt-inline-flag">
                        <CountryFlag
                          code={activeLeague.countryCode}
                          flag={activeLeague.countryFlag}
                          size={24}
                        />
                        <span>
                          {activeLeague.leagueName} · {activeLeague.countryName}
                        </span>
                      </CardTitle>
                      <CardSubtitle>
                        Top {activeLeague.continentalSpots || 4} Copas · Últimos{' '}
                        {activeLeague.relegationDirect || 2} zona de descenso
                      </CardSubtitle>
                    </div>
                    <div className="dt-pill-group">
                      <Badge variant="felt">
                        Fecha {activeLeague.playedRounds || 0} de {activeLeague.totalRounds || 0}
                      </Badge>
                      {activeLeague.champion && (
                        <Badge variant="gold">
                          Campeón: {activeLeague.champion.name}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardBody>
                  <div className="dt-table-wrap">
                    <table className="dt-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Club</th>
                          <th>OVR</th>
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
                        {activeLeagueStandings.map((row) => {
                          const total = activeLeagueStandings.length;
                          const zoneClass =
                            row.pos <= (activeLeague.continentalSpots || 4)
                              ? 'is-zone-up'
                              : row.pos > total - (activeLeague.relegationDirect || 2)
                              ? 'is-zone-down'
                              : '';

                          return (
                            <tr
                              key={row.clubId}
                              className={`${onInspectClub ? 'is-clickable ' : ''}${zoneClass} ${
                                row.clubId === career.userClubId ? 'is-user' : ''
                              }`}
                              onClick={() => onInspectClub?.(row.clubId, activeLeague.countryCode)}
                            >
                              <td className="mono-num">{row.pos}</td>
                              <td>
                                {onInspectClub ? (
                                  <button
                                    type="button"
                                    className="dt-link-btn dt-table-club"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onInspectClub(row.clubId, activeLeague.countryCode);
                                    }}
                                  >
                                    <ClubCrest
                                      logo={row.logo}
                                      colors={row.colors}
                                      shortName={row.shortName}
                                      size={22}
                                    />
                                    <span>{row.name}</span>
                                  </button>
                                ) : (
                                  <span className="dt-table-club">
                                    <ClubCrest
                                      logo={row.logo}
                                      colors={row.colors}
                                      shortName={row.shortName}
                                      size={22}
                                    />
                                    <span>{row.name}</span>
                                  </span>
                                )}
                              </td>
                              <td className="mono-num">{row.ovr}</td>
                              <td className="mono-num">{row.played}</td>
                              <td className="mono-num">{row.won}</td>
                              <td className="mono-num">{row.drawn}</td>
                              <td className="mono-num">{row.lost}</td>
                              <td className="mono-num">{row.gf}</td>
                              <td className="mono-num">{row.ga}</td>
                              <td className="mono-num">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                              <td className="mono-num">
                                <strong>{row.pts}</strong>
                              </td>
                              <td>
                                <span className="dt-form-dots">
                                  {(row.form || []).map((f, i) => (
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
                </CardBody>
              </Card>

              <div className="dt-leaders-grid">
                <Card>
                  <CardHeader>
                    <CardTitle>Última Fecha Jugada</CardTitle>
                  </CardHeader>
                  <CardBody>
                    {activeLeagueLastResults.length === 0 ? (
                      <p className="dt-muted">Todavía no se jugaron fechas en esta liga.</p>
                    ) : (
                      <ul className="dt-mini-results" role="list">
                        {activeLeagueLastResults.slice(0, 12).map((m, idx) => (
                          <li key={`${m.homeId}-${m.awayId}-${idx}`}>
                            <span>{m.homeShort || m.homeName}</span>
                            <Badge variant="default" className="mono-num">
                              {m.homeGoals} - {m.awayGoals}
                            </Badge>
                            <span>{m.awayShort || m.awayName}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardBody>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Goleadores de la Liga</CardTitle>
                  </CardHeader>
                  <CardBody>
                    {activeLeagueLeaders.scorers.length === 0 ? (
                      <p className="dt-muted">Todavía no se registraron goles.</p>
                    ) : (
                      <ul className="dt-leaders-list" role="list">
                        {activeLeagueLeaders.scorers.slice(0, 8).map((p, i) => (
                          <li key={p.playerId}>
                            <span>
                              {i + 1}. <strong>{p.name}</strong> ({p.clubShort})
                            </span>
                            <Badge variant="gold">{p.goals} goles</Badge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardBody>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {!isLoadingWorld && subTab === 'cups' && (
        <CupBracketView
          career={career}
          worldOnly
          defaultRegion={career.continent === 'europe' ? 'conmebol' : 'uefa'}
          onInspectClub={onInspectClub}
        />
      )}

      {!isLoadingWorld && subTab === 'ranking' && (
        <div className="dt-world-layout">
          {userRankingRow && (
            <Card variant="felt">
              <CardBody>
                <div className="dt-world-user-banner">
                  <div className="dt-topbar__club">
                    <ClubCrest
                      logo={userRankingRow.logo}
                      colors={userRankingRow.colors}
                      shortName={userRankingRow.shortName}
                      size={48}
                    />
                    <div>
                      <Badge variant="gold">Tu Posición en el Ranking Mundial</Badge>
                      <h3 className="dt-on-dark-title">
                        #{userRankingRow.worldRank} del Mundo · {userRankingRow.name}
                      </h3>
                      <p className="dt-world-user-banner__sub">
                        #{userRankingRow.continentRank} en{' '}
                        {userRankingRow.continent === 'europe' ? 'Europa' : 'América'} ·{' '}
                        {userRankingRow.leagueName} ({userRankingRow.countryName})
                      </p>
                    </div>
                  </div>

                  <div className="dt-stat-chips">
                    <div className="dt-stat-chip">
                      <span>PUNTOS</span>
                      <strong>{userRankingRow.rankingPoints}</strong>
                    </div>
                    <div className="dt-stat-chip">
                      <span>OVR</span>
                      <strong>{userRankingRow.ovr}</strong>
                    </div>
                    <div className="dt-stat-chip">
                      <span>PRESTIGIO</span>
                      <strong>{userRankingRow.prestige}</strong>
                    </div>
                    <div className="dt-stat-chip">
                      <span>VALOR</span>
                      <strong>€{userRankingRow.squadValue.toFixed(0)}M</strong>
                    </div>
                    <div className="dt-stat-chip">
                      <span>TÍTULOS</span>
                      <strong>{userRankingRow.titles}</strong>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Ranking Global de Clubes ({filteredRanking.length})</CardTitle>
                  <CardSubtitle>
                    Calculado según prestigio histórico, calidad del plantel (OVR), rendimiento liguero y títulos ganados.
                  </CardSubtitle>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-market-filters">
                <label className="dt-field">
                  <span className="dt-label">Ámbito</span>
                  <select
                    className="dt-select"
                    value={rankScope}
                    onChange={(e) => setRankScope(e.target.value)}
                  >
                    <option value="all">Todo el Mundo</option>
                    <option value="america">América</option>
                    <option value="europe">Europa</option>
                    {allLeaguesList.map((lg) => (
                      <option key={lg.countryCode} value={lg.countryCode}>
                        {lg.countryFlag} {lg.countryName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Ordenar por</span>
                  <select
                    className="dt-select"
                    value={rankSortBy}
                    onChange={(e) => setRankSortBy(e.target.value)}
                  >
                    <option value="points">Coeficiente Mundial (Pts)</option>
                    <option value="ovr">OVR del Plantel</option>
                    <option value="value">Valor de Plantel (€M)</option>
                    <option value="prestige">Prestigio del Club</option>
                    <option value="titles">Títulos en Carrera</option>
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Buscar club o liga</span>
                  <div className="dt-search-wrap">
                    <Search size={15} />
                    <input
                      type="text"
                      className="dt-input"
                      placeholder="Ej: Real Madrid, Flamengo, River..."
                      value={rankSearch}
                      onChange={(e) => setRankSearch(e.target.value)}
                    />
                  </div>
                </label>
              </div>

              <div className="dt-table-wrap">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Club</th>
                      <th>Liga</th>
                      <th>Pos. Liga</th>
                      <th>OVR</th>
                      <th>Prestigio</th>
                      <th>Valor Plantel</th>
                      <th>Títulos</th>
                      <th>Pts Ranking</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRanking.map((row) => (
                      <tr
                        key={`${row.countryCode}-${row.clubId}`}
                        className={`${onInspectClub ? 'is-clickable ' : ''}${
                          row.isUser ? 'is-user' : ''
                        }`}
                        onClick={() => onInspectClub?.(row.clubId, row.countryCode)}
                      >
                        <td className="mono-num">
                          <strong>{row.worldRank}</strong>
                        </td>
                        <td>
                          {onInspectClub ? (
                            <button
                              type="button"
                              className="dt-link-btn dt-table-club"
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectClub(row.clubId, row.countryCode);
                              }}
                            >
                              <ClubCrest
                                logo={row.logo}
                                colors={row.colors}
                                shortName={row.shortName}
                                size={22}
                              />
                              <span>{row.name}</span>
                              {row.isUser && <Badge variant="gold">Tu Club</Badge>}
                            </button>
                          ) : (
                            <span className="dt-table-club">
                              <ClubCrest
                                logo={row.logo}
                                colors={row.colors}
                                shortName={row.shortName}
                                size={22}
                              />
                              <span>{row.name}</span>
                              {row.isUser && <Badge variant="gold">Tu Club</Badge>}
                            </span>
                          )}
                        </td>
                        <td>
                          <span className="dt-inline-flag">
                            <CountryFlag
                              code={row.countryCode}
                              flag={row.countryFlag}
                              size={16}
                            />
                            <span>{row.leagueName}</span>
                          </span>
                        </td>
                        <td className="mono-num">
                          {row.played > 0 ? `#${row.leaguePos}` : '-'}
                        </td>
                        <td className="mono-num">
                          <strong>{row.ovr}</strong>
                        </td>
                        <td className="mono-num">{row.prestige}</td>
                        <td className="mono-num">€{row.squadValue.toFixed(1)}M</td>
                        <td className="mono-num">{row.titles}</td>
                        <td className="mono-num">
                          <Badge variant={row.worldRank <= 10 ? 'gold' : 'felt'}>
                            {row.rankingPoints}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredRanking.length > 60 && (
                <div className="dt-playoff-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowAllRanking((v) => !v)}
                  >
                    {showAllRanking
                      ? 'Mostrar solo Top 60'
                      : `Mostrar todos (${filteredRanking.length} clubes)`}
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {!isLoadingWorld && subTab === 'transfers' && (
        <div className="dt-world-layout">
          <div className="dt-summary-grid">
            <div className="dt-summary-box">
              <ArrowLeftRight size={20} />
              <div>
                <span>Operaciones registradas</span>
                <strong className="mono-num">{transferStats.count} fichajes</strong>
                <small>Incluye pases IA locales, mundiales y propios</small>
              </div>
            </div>

            <div className="dt-summary-box">
              <TrendingUp size={20} />
              <div>
                <span>Volumen de mercado</span>
                <strong className="mono-num">€{transferStats.totalVolume.toFixed(1)}M</strong>
                <small>Suma de transferencias filtradas</small>
              </div>
            </div>

            <div className="dt-summary-box dt-summary-box--up">
              <Trophy size={20} />
              <div>
                <span>Pase más caro</span>
                {transferStats.topTransfer ? (
                  <>
                    <strong>
                      {transferStats.topTransfer.playerName} (€
                      {transferStats.topTransfer.fee.toFixed(1)}M)
                    </strong>
                    <small>
                      {transferStats.topTransfer.fromClubShort} →{' '}
                      {transferStats.topTransfer.toClubName}
                    </small>
                  </>
                ) : (
                  <strong>Sin movimientos aún</strong>
                )}
              </div>
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <div>
                  <CardTitle>Tablero de Fichajes</CardTitle>
                  <CardSubtitle>
                    Movimientos realizados por clubes de tu liga y del resto del mundo en las ventanas de pases.
                  </CardSubtitle>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-market-filters">
                <label className="dt-field">
                  <span className="dt-label">Temporada</span>
                  <select
                    className="dt-select"
                    value={transferSeason}
                    onChange={(e) => setTransferSeason(e.target.value)}
                  >
                    <option value="all">Todas</option>
                    {transferSeasons.map((yr) => (
                      <option key={yr} value={yr}>
                        Temp. {yr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Alcance</span>
                  <select
                    className="dt-select"
                    value={transferScope}
                    onChange={(e) => setTransferScope(e.target.value)}
                  >
                    <option value="all">Todos los fichajes</option>
                    <option value="local">Tu País ({career.countryName})</option>
                    <option value="world">Resto del Mundo</option>
                    <option value="user">Solo Tu Club</option>
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">País</span>
                  <select
                    className="dt-select"
                    value={transferCountry}
                    onChange={(e) => setTransferCountry(e.target.value)}
                  >
                    <option value="all">Todos los países</option>
                    {allLeaguesList.map((lg) => (
                      <option key={lg.countryCode} value={lg.countryCode}>
                        {lg.countryFlag} {lg.countryName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Ordenar por</span>
                  <select
                    className="dt-select"
                    value={transferSort}
                    onChange={(e) => setTransferSort(e.target.value)}
                  >
                    <option value="recent">Más recientes</option>
                    <option value="fee">Más caros (€M)</option>
                    <option value="ovr">Mayor OVR</option>
                  </select>
                </label>

                <label className="dt-field">
                  <span className="dt-label">Buscar jugador o club</span>
                  <div className="dt-search-wrap">
                    <Search size={15} />
                    <input
                      type="text"
                      className="dt-input"
                      placeholder="Ej: Mbappé, Boca, Chelsea..."
                      value={transferSearch}
                      onChange={(e) => setTransferSearch(e.target.value)}
                    />
                  </div>
                </label>
              </div>

              {filteredTransfers.length === 0 ? (
                <p className="dt-muted">
                  No hay transferencias registradas con esos filtros. Avanzá fechas o abrí el mercado para ver actividad de los clubes.
                </p>
              ) : (
                <div className="dt-table-wrap">
                  <table className="dt-table">
                    <thead>
                      <tr>
                        <th>Temp.</th>
                        <th>Jugador</th>
                        <th>Pos</th>
                        <th>OVR</th>
                        <th>Origen</th>
                        <th></th>
                        <th>Destino</th>
                        <th>Monto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransfers.slice(0, 100).map((tr) => (
                        <tr key={tr.id} className={tr.isUserInvolved ? 'is-user' : ''}>
                          <td className="mono-num">
                            {tr.seasonYear} · F{tr.round || 1}
                          </td>
                          <td>
                            <strong>{tr.playerName}</strong>
                            <span className="dt-muted"> ({tr.playerAge}a)</span>
                          </td>
                          <td>
                            <Badge
                              variant="felt"
                              title={ROLE_META[tr.playerRole]?.label || tr.playerPos}
                            >
                              {tr.playerRole || tr.playerPos}
                            </Badge>
                          </td>
                          <td className="mono-num">
                            <strong>{tr.playerOvr}</strong>
                          </td>
                          <td>
                            <span className="dt-inline-flag">
                              {tr.fromCountryCode && (
                                <CountryFlag
                                  code={tr.fromCountryCode}
                                  flag={tr.fromCountryFlag}
                                  size={15}
                                />
                              )}
                              <span>{tr.fromClubName}</span>
                            </span>
                          </td>
                          <td className="dt-transfer-arrow">
                            <ArrowRight size={14} />
                          </td>
                          <td>
                            <span className="dt-inline-flag">
                              {tr.toCountryCode && (
                                <CountryFlag
                                  code={tr.toCountryCode}
                                  flag={tr.toCountryFlag}
                                  size={15}
                                />
                              )}
                              <strong>{tr.toClubName}</strong>
                            </span>
                          </td>
                          <td className="mono-num">
                            <Badge variant={tr.fee >= 20 ? 'gold' : 'default'}>
                              €{(tr.fee || 0).toFixed(1)}M
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
