import { useMemo } from 'react';
import { Award, Shield, Trophy } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Badge } from '../../../components/ui/Badge';
import { ClubCrest, CountryFlag } from './ClubCrest';
import { POS_LABELS, ROLE_META } from '../engine/constants.js';
import { computeStandings } from '../engine/leagueEngine.js';
import { getWorldLeagueStandings } from '../engine/worldEngine.js';
import { COUNTRY_FLAGS_MAP, isUserInCup } from '../engine/cupEngine.js';

function resolveClubDetails(career, clubRef) {
  if (!career || !clubRef?.clubId) return null;
  const targetId = clubRef.clubId;

  // 1. Buscar en ligas locales (1ª y 2ª división)
  for (const [tier, div] of [
    [1, career.tier1],
    [2, career.tier2],
  ]) {
    const club = div?.clubs?.find((c) => c.id === targetId);
    if (!club) continue;

    const standings = computeStandings(div.clubs, div.fixtures || []);
    const row = standings.find((r) => r.clubId === targetId) || {
      pos: '-',
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      form: [],
    };

    const clubById = new Map(div.clubs.map((c) => [c.id, c]));
    const homeSplit = { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 };
    const awaySplit = { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 };
    const recentMatches = [];

    (div.fixtures || []).forEach((roundMatches, rIdx) => {
      for (const m of roundMatches) {
        if (!m.played) continue;
        if (m.homeId !== targetId && m.awayId !== targetId) continue;
        const isHome = m.homeId === targetId;
        const gf = isHome ? m.homeGoals : m.awayGoals;
        const gc = isHome ? m.awayGoals : m.homeGoals;
        const opp = clubById.get(isHome ? m.awayId : m.homeId);
        const split = isHome ? homeSplit : awaySplit;

        split.pj += 1;
        split.gf += gf;
        split.gc += gc;
        let outcome = 'E';
        if (gf > gc) {
          split.g += 1;
          split.pts += 3;
          outcome = 'G';
        } else if (gf < gc) {
          split.p += 1;
          outcome = 'P';
        } else {
          split.e += 1;
          split.pts += 1;
        }

        recentMatches.push({
          id: m.id,
          round: m.round || rIdx + 1,
          isHome,
          oppName: opp?.name || opp?.shortName || 'Rival',
          oppShort: opp?.shortName || 'RIV',
          oppLogo: opp?.logo || null,
          oppColors: opp?.colors,
          gf,
          gc,
          outcome,
        });
      }
    });

    const players = [...(club.players || [])].sort(
      (a, b) => (b.ovr || 0) - (a.ovr || 0) || (b.seasonStats?.goals || 0) - (a.seasonStats?.goals || 0)
    );
    const squadValue =
      Math.round(players.reduce((acc, p) => acc + (p.value || 0), 0) * 10) / 10;
    const avgAge = players.length
      ? (players.reduce((acc, p) => acc + (p.age || 24), 0) / players.length).toFixed(1)
      : '-';

    const topScorers = [...players]
      .filter((p) => (p.seasonStats?.goals || 0) > 0)
      .sort((a, b) => (b.seasonStats?.goals || 0) - (a.seasonStats?.goals || 0) || (b.ovr || 0) - (a.ovr || 0))
      .slice(0, 3);

    const topAssisters = [...players]
      .filter((p) => (p.seasonStats?.assists || 0) > 0)
      .sort((a, b) => (b.seasonStats?.assists || 0) - (a.seasonStats?.assists || 0) || (b.ovr || 0) - (a.ovr || 0))
      .slice(0, 3);

    let titles = 0;
    if (club.id === career.userClubId && career.trophies) {
      titles =
        (career.trophies.league || 0) +
        (career.trophies.tier2 || 0) +
        (career.trophies.nationalCup || 0) +
        (career.trophies.continentalMain || 0) +
        (career.trophies.continentalSecondary || 0) +
        (career.trophies.continentalTertiary || 0);
    } else {
      for (const h of career.history || []) {
        if (h.t1Champion === club.name) titles += 1;
      }
    }

    return {
      isLocal: true,
      isUser: club.id === career.userClubId,
      id: club.id,
      name: club.name,
      shortName: club.shortName,
      logo: club.logo || null,
      colors: club.colors,
      stadium: club.stadium || 'Estadio Principal',
      countryCode: career.countryCode,
      countryName: career.countryName,
      countryFlag: career.countryFlag,
      leagueName: div.name,
      tier,
      ovr: club.ratings?.overall || club.baseOvr || 70,
      ratings: club.ratings || null,
      formation: club.tactics?.formation || '4-3-3',
      prestige: club.prestige || club.baseOvr || 70,
      budget: club.budget ?? 0,
      squadValue,
      avgAge,
      titles,
      standingsRow: row,
      homeSplit,
      awaySplit,
      recentMatches: recentMatches.slice(-5).reverse(),
      players,
      topScorers,
      topAssisters,
    };
  }

  // 2. Buscar en ligas del mundo
  const allLeagues = Object.values(career.world?.leagues || {});
  const orderedLeagues = clubRef.countryCode
    ? [
        ...allLeagues.filter((l) => l.countryCode === clubRef.countryCode),
        ...allLeagues.filter((l) => l.countryCode !== clubRef.countryCode),
      ]
    : allLeagues;

  for (const lg of orderedLeagues) {
    const club = lg.clubs?.find((c) => c.id === targetId);
    if (!club) continue;

    const standings = getWorldLeagueStandings(lg);
    const row = standings.find((r) => r.clubId === targetId) || {
      pos: '-',
      played: club.played || 0,
      won: club.won || 0,
      drawn: club.drawn || 0,
      lost: club.lost || 0,
      gf: club.gf || 0,
      ga: club.ga || 0,
      gd: (club.gf || 0) - (club.ga || 0),
      pts: club.pts || 0,
      form: club.form || [],
    };

    const keyPlayers = [...(club.keyPlayers || [])].sort(
      (a, b) => (b.ovr || 0) - (a.ovr || 0) || (b.goals || 0) - (a.goals || 0)
    );
    const topScorers = [...keyPlayers]
      .filter((p) => (p.goals || 0) > 0)
      .sort((a, b) => (b.goals || 0) - (a.goals || 0) || (b.ovr || 0) - (a.ovr || 0))
      .slice(0, 3);
    const topAssisters = [...keyPlayers]
      .filter((p) => (p.assists || 0) > 0)
      .sort((a, b) => (b.assists || 0) - (a.assists || 0) || (b.ovr || 0) - (a.ovr || 0))
      .slice(0, 3);

    return {
      isLocal: false,
      isUser: false,
      id: club.id,
      name: club.name,
      shortName: club.shortName,
      logo: club.logo || null,
      colors: club.colors,
      stadium: club.stadium || null,
      countryCode: lg.countryCode,
      countryName: lg.countryName,
      countryFlag: lg.countryFlag || COUNTRY_FLAGS_MAP[lg.countryCode] || '',
      leagueName: lg.leagueName,
      tier: 1,
      ovr: club.ovr || club.baseOvr || 72,
      ratings: null,
      formation: null,
      prestige: club.prestige || 72,
      budget: club.budget ?? null,
      squadValue: club.squadValue ?? 0,
      avgAge: keyPlayers.length
        ? (keyPlayers.reduce((acc, p) => acc + (p.age || 25), 0) / keyPlayers.length).toFixed(1)
        : '-',
      titles: club.titles || 0,
      standingsRow: row,
      homeSplit: null,
      awaySplit: null,
      recentMatches: [],
      players: keyPlayers,
      topScorers,
      topAssisters,
    };
  }

  // 3. Fallback desde registros de copas
  for (const cup of [
    ...Object.values(career.cups || {}),
    ...Object.values(career.worldCups || {}),
  ]) {
    if (!cup) continue;
    const reg =
      cup.clubRegistry?.[targetId] ||
      cup.externalClubs?.find((c) => c.id === targetId);
    if (!reg) continue;
    return {
      isLocal: false,
      isUser: false,
      id: reg.id,
      name: reg.name,
      shortName: reg.shortName,
      logo: reg.logo || null,
      colors: reg.colors,
      stadium: reg.stadium || null,
      countryCode: reg.countryCode || '',
      countryName: reg.countryCode ? reg.countryCode.toUpperCase() : '',
      countryFlag: reg.countryFlag || COUNTRY_FLAGS_MAP[reg.countryCode] || '',
      leagueName: 'Competencia Internacional',
      tier: 1,
      ovr: reg.ovr || reg.baseOvr || 72,
      ratings: null,
      formation: null,
      prestige: reg.prestige || 72,
      budget: null,
      squadValue: 0,
      avgAge: '-',
      titles: 0,
      standingsRow: null,
      homeSplit: null,
      awaySplit: null,
      recentMatches: [],
      players: reg.players || [],
      topScorers: [],
      topAssisters: [],
    };
  }

  return null;
}

export function ClubDetailModal({
  isOpen,
  onClose,
  career,
  clubRef,
  onInspectPlayer,
}) {
  const details = useMemo(
    () => (isOpen ? resolveClubDetails(career, clubRef) : null),
    [isOpen, career, clubRef]
  );

  const cupBadges = useMemo(() => {
    if (!career || !details) return [];
    const list = [];
    for (const cup of [
      ...Object.values(career.cups || {}),
      ...Object.values(career.worldCups || {}),
    ]) {
      if (!cup) continue;
      if (isUserInCup(cup, details.id)) {
        list.push({
          key: cup.key || cup.name,
          name: cup.name,
          won: cup.championId === details.id,
        });
      }
    }
    return list;
  }, [career, details]);

  if (!isOpen || !details) {
    return <Modal isOpen={false} onClose={onClose} title="" />;
  }

  const row = details.standingsRow;
  const maxPts = (row?.played || 0) * 3;
  const effectiveness =
    maxPts > 0 ? Math.round(((row?.pts || 0) / maxPts) * 100) : 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={details.name}>
      <div className="dt-club-modal">
        <div className="dt-club-modal__head">
          <ClubCrest
            logo={details.logo}
            colors={details.colors}
            shortName={details.shortName}
            size={52}
          />
          <div className="dt-club-modal__title">
            <div className="dt-player-modal__badges">
              {details.isUser && <Badge variant="gold">Tu Club</Badge>}
              <Badge variant="felt">OVR {details.ovr}</Badge>
              <Badge variant="default">Prestigio {details.prestige}</Badge>
              {details.formation && <Badge variant="default">{details.formation}</Badge>}
              {details.titles > 0 && (
                <Badge variant="gold">
                  <Trophy size={12} />
                  <span>{details.titles} título{details.titles === 1 ? '' : 's'}</span>
                </Badge>
              )}
            </div>
            <p className="dt-muted">
              <span className="dt-inline-flag">
                <CountryFlag
                  code={details.countryCode}
                  flag={details.countryFlag}
                  size={15}
                />
                <span>
                  {details.leagueName}
                  {details.countryName ? ` · ${details.countryName}` : ''}
                </span>
              </span>
              {details.stadium ? ` · ${details.stadium}` : ''}
            </p>
            <p className="dt-muted" style={{ fontSize: '0.8rem', marginTop: '2px' }}>
              {details.budget != null && (
                <>
                  Caja: <strong>€{Number(details.budget).toFixed(1)}M</strong> ·{' '}
                </>
              )}
              {details.squadValue > 0 && (
                <>
                  Valor plantel: <strong>€{Number(details.squadValue).toFixed(1)}M</strong> ·{' '}
                </>
              )}
              Edad prom.: <strong>{details.avgAge}</strong>
            </p>
          </div>
        </div>

        {row && (
          <>
            <h4 className="dt-subhead">Estadísticas en Liga ({details.leagueName})</h4>
            <div className="dt-stat-chips">
              <div className="dt-stat-chip">
                <span>Posición</span>
                <strong>#{row.pos}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>Puntos</span>
                <strong>{row.pts}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>PJ</span>
                <strong>{row.played}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>G - E - P</span>
                <strong>
                  {row.won}-{row.drawn}-{row.lost}
                </strong>
              </div>
              <div className="dt-stat-chip">
                <span>GF / GC</span>
                <strong>
                  {row.gf} / {row.ga}
                </strong>
              </div>
              <div className="dt-stat-chip">
                <span>Dif. Gol</span>
                <strong>{row.gd > 0 ? `+${row.gd}` : row.gd}</strong>
              </div>
              <div className="dt-stat-chip">
                <span>Efectividad</span>
                <strong>{row.played > 0 ? `${effectiveness}%` : '-'}</strong>
              </div>
            </div>
          </>
        )}

        {details.ratings && (
          <div className="dt-club-modal__split">
            <div className="dt-club-modal__box">
              <span className="dt-label">Nivel por Líneas</span>
              <div className="dt-club-modal__nums mono-num">
                <span>ATA {details.ratings.attack}</span>
                <span>MED {details.ratings.midfield}</span>
                <span>DEF {details.ratings.defense}</span>
              </div>
            </div>
            {details.homeSplit && details.awaySplit && (
              <div className="dt-club-modal__box">
                <span className="dt-label">Local / Visitante</span>
                <div className="dt-club-modal__nums mono-num">
                  <span>
                    L: {details.homeSplit.g}-{details.homeSplit.e}-{details.homeSplit.p} (
                    {details.homeSplit.pts} pts)
                  </span>
                  <span>
                    V: {details.awaySplit.g}-{details.awaySplit.e}-{details.awaySplit.p} (
                    {details.awaySplit.pts} pts)
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {(row?.form?.length > 0 || cupBadges.length > 0) && (
          <div className="dt-club-modal__meta-row">
            {row?.form?.length > 0 && (
              <div>
                <span className="dt-label">Racha reciente</span>
                <div className="dt-form-dots" style={{ marginTop: '4px' }}>
                  {row.form.map((f, i) => (
                    <span key={i} className={`dt-form-dot is-${f}`}>
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {cupBadges.length > 0 && (
              <div>
                <span className="dt-label">Copas de la Temporada</span>
                <div className="dt-club-modal__cups">
                  {cupBadges.map((c) => (
                    <Badge key={c.key} variant={c.won ? 'gold' : 'default'}>
                      {c.won ? <Award size={12} /> : <Shield size={12} />}
                      <span>
                        {c.name}
                        {c.won ? ' (Campeón)' : ''}
                      </span>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {details.recentMatches.length > 0 && (
          <>
            <h4 className="dt-subhead">Últimos Partidos en Liga</h4>
            <div className="dt-club-modal__recent">
              {details.recentMatches.map((m) => (
                <div key={m.id} className="dt-club-modal__match-row">
                  <span className="dt-fixture-round mono-num">F{m.round}</span>
                  <Badge variant={m.isHome ? 'felt' : 'default'}>
                    {m.isHome ? 'L' : 'V'}
                  </Badge>
                  <span className="dt-club-modal__opp">
                    <ClubCrest
                      logo={m.oppLogo}
                      colors={m.oppColors}
                      shortName={m.oppShort}
                      size={18}
                    />
                    <span>{m.oppName}</span>
                  </span>
                  <strong className="mono-num">
                    {m.gf} - {m.gc}
                  </strong>
                  <span className={`dt-form-dot is-${m.outcome}`}>{m.outcome}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {(details.topScorers.length > 0 || details.topAssisters.length > 0) && (
          <div className="dt-club-modal__leaders">
            <div>
              <h4 className="dt-subhead">Goleadores del Club</h4>
              {details.topScorers.length === 0 ? (
                <p className="dt-muted" style={{ fontSize: '0.8rem' }}>Sin goles aún.</p>
              ) : (
                <ul className="dt-leaders-list" role="list">
                  {details.topScorers.map((p, idx) => (
                    <li key={p.id}>
                      <span>
                        {idx + 1}. <strong>{p.name}</strong>
                      </span>
                      <Badge variant="gold">
                        {details.isLocal ? p.seasonStats?.goals : p.goals} goles
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h4 className="dt-subhead">Asistidores del Club</h4>
              {details.topAssisters.length === 0 ? (
                <p className="dt-muted" style={{ fontSize: '0.8rem' }}>Sin asistencias aún.</p>
              ) : (
                <ul className="dt-leaders-list" role="list">
                  {details.topAssisters.map((p, idx) => (
                    <li key={p.id}>
                      <span>
                        {idx + 1}. <strong>{p.name}</strong>
                      </span>
                      <Badge variant="felt">
                        {details.isLocal ? p.seasonStats?.assists : p.assists} asist.
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {details.players.length > 0 && (
          <>
            <h4 className="dt-subhead">
              {details.isLocal
                ? `Plantel y Estadísticas (${details.players.length})`
                : `Figuras del Club (${details.players.length})`}
            </h4>
            <div className="dt-table-wrap dt-club-modal__roster">
              <table className="dt-table dt-table--compact">
                <thead>
                  <tr>
                    <th>Pos</th>
                    <th>Jugador</th>
                    <th>Edad</th>
                    <th>OVR</th>
                    {details.isLocal && <th>PJ</th>}
                    <th>G</th>
                    <th>A</th>
                    <th>{details.isLocal ? 'Nota' : 'Valor'}</th>
                  </tr>
                </thead>
                <tbody>
                  {details.players.map((p) => {
                    const apps = details.isLocal ? p.seasonStats?.apps || 0 : null;
                    const goals = details.isLocal ? p.seasonStats?.goals || 0 : p.goals || 0;
                    const assists = details.isLocal
                      ? p.seasonStats?.assists || 0
                      : p.assists || 0;
                    const avgRating =
                      details.isLocal && apps > 0
                        ? (p.seasonStats.ratingSum / apps).toFixed(1)
                        : '-';
                    const roleCode = p.role || POS_LABELS[p.pos] || p.pos;

                    return (
                      <tr key={p.id}>
                        <td>
                          <Badge
                            variant="felt"
                            title={ROLE_META[roleCode]?.label || p.pos}
                          >
                            {roleCode}
                          </Badge>
                        </td>
                        <td>
                          {details.isLocal && onInspectPlayer ? (
                            <button
                              type="button"
                              className="dt-link-btn"
                              onClick={() =>
                                onInspectPlayer(p, details.name, details.isUser)
                              }
                            >
                              <strong>{p.name}</strong>
                            </button>
                          ) : (
                            <strong>{p.name}</strong>
                          )}
                        </td>
                        <td className="mono-num">{p.age}</td>
                        <td className="mono-num">
                          <strong>{p.ovr}</strong>
                        </td>
                        {details.isLocal && <td className="mono-num">{apps}</td>}
                        <td className="mono-num">{goals}</td>
                        <td className="mono-num">{assists}</td>
                        <td className="mono-num">
                          {details.isLocal
                            ? avgRating
                            : `€${Number(p.value || 0).toFixed(1)}M`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
