import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  DollarSign,
  Play,
  RefreshCw,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import { Card, CardBody, CardHeader, CardSubtitle, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ClubCrest, CountryFlag } from '../../games/dt-liga/components/ClubCrest';
import { PitchView } from '../../games/dt-liga/components/PitchView';
import {
  FORMATION_IDS,
  FORMATIONS,
  MENTALITIES,
  POS_LABELS,
  PRESSING_STYLES,
  ROLE_ORDER,
} from '../../games/dt-liga/engine/constants.js';
import './OnlineDtLiga.css';

export function OnlineDtLiga({ gameState, players, myPlayerId, isHost, onAction }) {
  const [tab, setTab] = useState('squad'); // 'squad' | 'table' | 'cup' | 'market'
  const [marketSubTab, setMarketSubTab] = useState('ai'); // 'ai' | 'friends' | 'inbox'
  const [tableTier, setTableTier] = useState(gameState.tier || 1);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [squadSort, setSquadSort] = useState('ovr'); // 'ovr' | 'fitness' | 'pos'
  const [marketSearch, setMarketSearch] = useState('');
  const [friendOfferAmounts, setFriendOfferAmounts] = useState({});

  const myClub = gameState.myClub;
  const isReady = Boolean(gameState.readyPlayers?.[myPlayerId]);
  const allPicked = players.every((p) => Boolean(gameState.clubAssignments?.[p.id]));

  const ownerNameByClub = useMemo(() => {
    const map = {};
    for (const p of players) {
      const cid = gameState.clubAssignments?.[p.id];
      if (cid) map[cid] = p.name;
    }
    return map;
  }, [players, gameState.clubAssignments]);

  const filteredMarket = useMemo(() => {
    const q = marketSearch.trim().toLowerCase();
    return (gameState.marketPool || []).filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.clubName.toLowerCase().includes(q)
    );
  }, [gameState.marketPool, marketSearch]);

  if (gameState.phase === 'club_select') {
    return (
      <div className="odt-wrap">
        <Card variant="felt">
          <CardHeader>
            <Badge variant="gold">
              <CountryFlag code={gameState.countryCode} flag={gameState.countryFlag} size={16} />
              <span>
                {gameState.divisionName} · Temp. {gameState.seasonYear}
              </span>
            </Badge>
            <CardTitle style={{ color: 'var(--ink-on-dark)', marginTop: '8px' }}>
              Elegí tu club para dirigir online
            </CardTitle>
            <CardSubtitle style={{ color: 'var(--ink-on-dark-muted)' }}>
              Cada jugador de la sala elige un club real distinto. El resto los dirige la IA.
            </CardSubtitle>
          </CardHeader>
        </Card>

        <div className="odt-clubs-grid">
          {gameState.clubsOverview.map((club) => {
            const owner = ownerNameByClub[club.id];
            const isMine = gameState.myClubId === club.id;
            const taken = Boolean(owner) && !isMine;
            return (
              <button
                key={club.id}
                type="button"
                disabled={taken}
                className={`odt-club-pick ${isMine ? 'is-mine' : ''} ${
                  taken ? 'is-taken' : ''
                }`}
                onClick={() => onAction('pick_club', { clubId: club.id })}
              >
                <ClubCrest
                  logo={club.logo}
                  colors={club.colors}
                  shortName={club.shortName}
                  size={42}
                />
                <div className="odt-club-pick__info">
                  <strong>{club.name}</strong>
                  <span>
                    OVR {club.ratings.overall} · €{club.budget.toFixed(1)}M
                  </span>
                  {owner && (
                    <Badge variant={isMine ? 'success' : 'gold'}>
                      {isMine ? 'Tu club' : owner}
                    </Badge>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {isHost && allPicked && (
          <div className="odt-center-action">
            <Button variant="primary" size="lg" onClick={() => onAction('start_season')}>
              <Play size={18} />
              <span>Iniciar Liga Online</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (gameState.phase === 'round_results') {
    const myMatch = gameState.lastRoundMatches.find(
      (m) => m.homeId === gameState.myClubId || m.awayId === gameState.myClubId
    );
    return (
      <div className="odt-wrap">
        <Card variant="felt">
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <Badge variant="gold">Fecha {gameState.lastRoundNumber} completada</Badge>
                <CardTitle style={{ color: 'var(--ink-on-dark)', marginTop: '6px' }}>
                  Resultados de la Jornada
                </CardTitle>
              </div>
              {isHost && (
                <Button variant="primary" size="md" onClick={() => onAction('next_round')}>
                  <span>
                    {gameState.currentRound >= gameState.totalRounds
                      ? 'Ver Cierre de Temporada'
                      : 'Ir a Próxima Fecha'}
                  </span>
                </Button>
              )}
            </div>
          </CardHeader>
        </Card>

        {myMatch && (
          <Card>
            <CardHeader>
              <CardTitle>Tu Partido</CardTitle>
            </CardHeader>
            <CardBody>
              <div className="odt-featured-score">
                <div className="odt-featured-team">
                  <ClubCrest
                    logo={myMatch.homeLogo}
                    colors={myMatch.homeColors}
                    shortName={myMatch.homeShort}
                    size={44}
                  />
                  <strong>{myMatch.homeName}</strong>
                </div>
                <div className="odt-featured-num mono-num">
                  {myMatch.homeGoals} - {myMatch.awayGoals}
                </div>
                <div className="odt-featured-team">
                  <ClubCrest
                    logo={myMatch.awayLogo}
                    colors={myMatch.awayColors}
                    shortName={myMatch.awayShort}
                    size={44}
                  />
                  <strong>{myMatch.awayName}</strong>
                </div>
              </div>
              {myMatch.events?.length > 0 && (
                <ul className="dt-news-list" role="list" style={{ marginTop: '12px' }}>
                  {myMatch.events.map((ev, i) => (
                    <li key={i}>
                      <strong className="mono-num">{ev.minute}&apos;</strong> {ev.text}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Todos los partidos</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="odt-results-list">
              {gameState.lastRoundMatches.map((m) => (
                <div
                  key={m.id}
                  className={`odt-result-row ${
                    m.homeOwner || m.awayOwner ? 'is-human' : ''
                  }`}
                >
                  <span>{m.homeName}</span>
                  <strong className="mono-num">
                    {m.homeGoals} - {m.awayGoals}
                  </strong>
                  <span>{m.awayName}</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (gameState.phase === 'season_over' && gameState.seasonSummary) {
    const s = gameState.seasonSummary;
    return (
      <div className="odt-wrap">
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>Fin de Temporada {s.seasonYear}</CardTitle>
                <CardSubtitle>
                  {gameState.countryFlag} {gameState.countryName}
                </CardSubtitle>
              </div>
              {isHost && (
                <Button variant="primary" size="lg" onClick={() => onAction('next_season')}>
                  <Play size={18} />
                  <span>Iniciar Temporada {s.seasonYear + 1}</span>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardBody>
            <div className="dt-summary-grid">
              <div className="dt-summary-box">
                <Trophy size={20} />
                <div>
                  <span>Campeón {gameState.tier1Name}</span>
                  <strong>
                    {s.t1Champion?.name} ({s.t1Champion?.pts} pts)
                  </strong>
                </div>
              </div>
              <div className="dt-summary-box">
                <Trophy size={20} />
                <div>
                  <span>Campeón {gameState.tier2Name}</span>
                  <strong>
                    {s.t2Champion?.name} ({s.t2Champion?.pts} pts)
                  </strong>
                </div>
              </div>
              <div className="dt-summary-box dt-summary-box--up">
                <div>
                  <span>Ascienden</span>
                  <strong>{s.promotedClubs.map((c) => c.name).join(', ')}</strong>
                </div>
              </div>
              <div className="dt-summary-box dt-summary-box--down">
                <div>
                  <span>Descienden</span>
                  <strong>{s.relegatedClubs.map((c) => c.name).join(', ')}</strong>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  // Fase: between_rounds
  const handleSelectPlayer = (playerId) => {
    if (!selectedPlayerId) {
      setSelectedPlayerId(playerId);
      return;
    }
    if (selectedPlayerId === playerId) {
      setSelectedPlayerId(null);
      return;
    }
    onAction('set_tactics', { swap: [selectedPlayerId, playerId] });
    setSelectedPlayerId(null);
  };

  const standings = tableTier === 1 ? gameState.t1Standings : gameState.t2Standings;
  const playerMap = new Map((myClub?.players || []).map((p) => [p.id, p]));
  const starterSet = new Set(myClub?.lineup?.starters || []);
  const benchSet = new Set(myClub?.lineup?.bench || []);
  const sortList = (list) => {
    return [...list].sort((a, b) => {
      if (squadSort === 'fitness') return b.stamina - a.stamina || b.ovr - a.ovr;
      if (squadSort === 'mixed') {
        return (b.ovr * 0.65 + b.stamina * 0.35) - (a.ovr * 0.65 + a.stamina * 0.35);
      }
      if (squadSort === 'pos') {
        return (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99) || b.ovr - a.ovr;
      }
      return b.ovr - a.ovr || b.stamina - a.stamina;
    });
  };
  const benchPlayers = sortList(
    (myClub?.lineup?.bench || []).map((id) => playerMap.get(id)).filter(Boolean)
  );
  const reservePlayers = sortList(
    (myClub?.players || []).filter((p) => !starterSet.has(p.id) && !benchSet.has(p.id))
  );

  const incomingHumanOffers = (gameState.humanOffers || []).filter(
    (o) => o.toClubId === gameState.myClubId
  );
  const outgoingHumanOffers = (gameState.humanOffers || []).filter(
    (o) => o.fromClubId === gameState.myClubId
  );

  return (
    <div className="odt-wrap">
      <Card variant="felt">
        <CardBody>
          <div className="dt-row-between">
            <div className="dt-topbar__club">
              {myClub && (
                <ClubCrest
                  logo={myClub.logo}
                  colors={myClub.colors}
                  shortName={myClub.shortName}
                  size={46}
                />
              )}
              <div>
                <h2 style={{ color: 'var(--ink-on-dark)' }}>{myClub?.name || 'Espectador'}</h2>
                <p style={{ color: 'var(--ink-on-dark-muted)', fontSize: '0.88rem' }} className="dt-inline-flag">
                  <CountryFlag code={gameState.countryCode} flag={gameState.countryFlag} size={16} />
                  <span>
                    {gameState.divisionName} · Fecha {gameState.currentRound + 1}/
                    {gameState.totalRounds} · Caja: €{myClub?.budget?.toFixed(1) || 0}M
                  </span>
                </p>
              </div>
            </div>

            <div className="odt-ready-box">
              <div className="odt-ready-pills">
                {players.map((p) => (
                  <Badge key={p.id} variant={gameState.readyPlayers?.[p.id] ? 'success' : 'warn'}>
                    {p.name}: {gameState.readyPlayers?.[p.id] ? 'Listo' : 'Armando'}
                  </Badge>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button
                  variant={isReady ? 'secondary' : 'primary'}
                  size="md"
                  onClick={() => onAction('toggle_ready')}
                >
                  <Check size={16} />
                  <span>{isReady ? 'Cancelar Listo' : 'Estoy Listo para Jugar'}</span>
                </Button>
                {isHost && (
                  <Button
                    variant="gold"
                    size="md"
                    onClick={() => onAction('force_simulate_round')}
                  >
                    <Play size={16} />
                    <span>Simular Fecha Ya</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="dt-tabs">
        {[
          { id: 'squad', label: 'Plantel y Táctica', icon: Users },
          { id: 'table', label: 'Tablas 1ª / 2ª', icon: Trophy },
          { id: 'cup', label: 'Copa de la Sala', icon: Shield },
          {
            id: 'market',
            label:
              incomingHumanOffers.length > 0
                ? `Mercado (${incomingHumanOffers.length})`
                : 'Mercado',
            icon: ShoppingBag,
          },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`dt-tab ${tab === t.id ? 'is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={16} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'squad' && myClub && (
        <div className="dt-squad-grid">
          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <CardTitle>Táctica y Titulares (OVR {myClub.ratings.overall})</CardTitle>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onAction('auto_lineup', { mode: 'ovr' })}
                  >
                    <RefreshCw size={14} />
                    <span>Mejor 11</span>
                  </Button>
                  <Button
                    variant="gold"
                    size="sm"
                    onClick={() => onAction('auto_lineup', { mode: 'mixed' })}
                  >
                    <RefreshCw size={14} />
                    <span>Mixto</span>
                  </Button>
                  <Button
                    variant="felt"
                    size="sm"
                    onClick={() => onAction('auto_lineup', { mode: 'fitness' })}
                  >
                    <RefreshCw size={14} />
                    <span>Por Físico</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <div className="dt-tactics-controls">
                <select
                  className="dt-select"
                  value={myClub.tactics.formation}
                  onChange={(e) => onAction('set_tactics', { formation: e.target.value })}
                >
                  {FORMATION_IDS.map((f) => (
                    <option key={f} value={f}>
                      {FORMATIONS[f].label}
                    </option>
                  ))}
                </select>
                <select
                  className="dt-select"
                  value={myClub.tactics.mentality}
                  onChange={(e) => onAction('set_tactics', { mentality: e.target.value })}
                >
                  {Object.values(MENTALITIES).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  className="dt-select"
                  value={myClub.tactics.pressing}
                  onChange={(e) => onAction('set_tactics', { pressing: e.target.value })}
                >
                  {Object.values(PRESSING_STYLES).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <PitchView
                club={myClub}
                selectedPlayerId={selectedPlayerId}
                onSelectPlayer={(pid) => handleSelectPlayer(pid)}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="dt-row-between">
                <CardTitle>Banco y Reservas</CardTitle>
                <select
                  className="dt-select"
                  style={{ width: 'auto' }}
                  value={squadSort}
                  onChange={(e) => setSquadSort(e.target.value)}
                  aria-label="Ordenar plantel"
                >
                  <option value="ovr">Ordenar: OVR</option>
                  <option value="mixed">Ordenar: Mixto</option>
                  <option value="fitness">Ordenar: Estado físico</option>
                  <option value="pos">Ordenar: Posición</option>
                </select>
              </div>
            </CardHeader>
            <CardBody>
              <h4 className="dt-subhead">Suplentes</h4>
              <div className="dt-roster-list">
                {benchPlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`dt-player-row ${selectedPlayerId === p.id ? 'is-selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="dt-player-row__pick"
                      onClick={() => handleSelectPlayer(p.id)}
                    >
                      <Badge variant="felt">{p.role || POS_LABELS[p.pos]}</Badge>
                      <div className="dt-player-row__info">
                        <strong>{p.name}</strong>
                        <span>
                          Energía {p.stamina}% · €{p.value}M
                        </span>
                      </div>
                      <span className="dt-ovr-pill mono-num">{p.ovr}</span>
                    </button>
                  </div>
                ))}
              </div>
              <h4 className="dt-subhead">Reservas</h4>
              <div className="dt-roster-list">
                {reservePlayers.map((p) => {
                  const unavailable = p.suspendedRounds > 0 || p.injuredRounds > 0;
                  return (
                    <div
                      key={p.id}
                      className={`dt-player-row ${selectedPlayerId === p.id ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="dt-player-row__pick"
                        onClick={() => handleSelectPlayer(p.id)}
                      >
                        <Badge variant={unavailable ? 'danger' : 'default'}>
                          {p.role || POS_LABELS[p.pos]}
                        </Badge>
                        <div className="dt-player-row__info">
                          <strong>{p.name}</strong>
                          <span>
                            {p.injuredRounds > 0
                              ? `Lesionado (${p.injuredRounds} f.)`
                              : p.suspendedRounds > 0
                              ? `Suspendido (${p.suspendedRounds} f.)`
                              : `Energía ${p.stamina}% · €${p.value}M`}
                          </span>
                        </div>
                        <span className="dt-ovr-pill mono-num">{p.ovr}</span>
                      </button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onAction('sell_player', { playerId: p.id })}
                      >
                        <DollarSign size={14} />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {tab === 'table' && (
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <CardTitle>
                {tableTier === 1 ? gameState.tier1Name : gameState.tier2Name}
              </CardTitle>
              <div className="dt-pill-group">
                <button
                  type="button"
                  className={`dt-pill ${tableTier === 1 ? 'is-active' : ''}`}
                  onClick={() => setTableTier(1)}
                >
                  1ª División
                </button>
                <button
                  type="button"
                  className={`dt-pill ${tableTier === 2 ? 'is-active' : ''}`}
                  onClick={() => setTableTier(2)}
                >
                  2ª División
                </button>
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
                    <th>DT</th>
                    <th>PJ</th>
                    <th>DG</th>
                    <th>Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row) => (
                    <tr
                      key={row.clubId}
                      className={row.clubId === gameState.myClubId ? 'is-user' : ''}
                    >
                      <td className="mono-num">{row.pos}</td>
                      <td>
                        <span className="dt-table-club">
                          <ClubCrest
                            logo={row.logo}
                            colors={row.colors}
                            shortName={row.shortName}
                            size={22}
                          />
                          <span>{row.name}</span>
                        </span>
                      </td>
                      <td>{ownerNameByClub[row.clubId] || 'IA'}</td>
                      <td className="mono-num">{row.played}</td>
                      <td className="mono-num">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                      <td className="mono-num">
                        <strong>{row.pts}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      {tab === 'cup' && (
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>{gameState.roomCup?.name || 'Copa de la Sala'}</CardTitle>
                <CardSubtitle>
                  Eliminación directa entre los clubes de la sala y potencias de la división (+€1.5M por pase, +€5M al campeón).
                </CardSubtitle>
              </div>
              {gameState.roomCup?.championName && (
                <Badge variant="gold">Campeón: {gameState.roomCup.championName}</Badge>
              )}
            </div>
          </CardHeader>
          <CardBody>
            {!gameState.roomCup ? (
              <p className="dt-muted">La Copa de la Sala comenzará al iniciar la temporada.</p>
            ) : (
              <div className="odt-cup-rounds">
                {gameState.roomCup.stageNames.map((stageName, sIdx) => {
                  const matches = gameState.roomCup.rounds?.[sIdx] || [];
                  const due = (gameState.roomCup.triggerRounds?.[sIdx] ?? 0) + 1;
                  const clubsById = gameState.roomCup.clubsById || {};
                  return (
                    <div key={stageName} className="odt-cup-col">
                      <div className="dt-row-between" style={{ marginBottom: '8px' }}>
                        <strong>{stageName}</strong>
                        <Badge variant="default">Fecha {due}</Badge>
                      </div>
                      {matches.length === 0 ? (
                        <p className="dt-muted" style={{ fontSize: '0.82rem' }}>
                          Por definirse
                        </p>
                      ) : (
                        <div className="odt-results-list">
                          {matches.map((m) => {
                            const h = clubsById[m.homeId];
                            const a = clubsById[m.awayId];
                            const isMine =
                              m.homeId === gameState.myClubId || m.awayId === gameState.myClubId;
                            return (
                              <div
                                key={m.id}
                                className={`odt-result-row ${isMine ? 'is-human' : ''}`}
                              >
                                <span>{h?.shortName || m.homeId}</span>
                                <strong className="mono-num">
                                  {m.played ? `${m.homeGoals} - ${m.awayGoals}` : 'vs'}
                                  {m.penalties ? ` (${m.penalties.home}-${m.penalties.away}p)` : ''}
                                </strong>
                                <span>{a?.shortName || m.awayId}</span>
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

      {tab === 'market' && myClub && (
        <Card>
          <CardHeader>
            <div className="dt-row-between">
              <div>
                <CardTitle>Mercado de la División</CardTitle>
                <CardSubtitle>
                  Caja €{myClub.budget.toFixed(1)}M · Podés fichar de clubes IA o negociar con otros amigos de la sala.
                </CardSubtitle>
              </div>
              <div className="dt-pill-group">
                <button
                  type="button"
                  className={`dt-pill ${marketSubTab === 'ai' ? 'is-active' : ''}`}
                  onClick={() => setMarketSubTab('ai')}
                >
                  Clubes IA
                </button>
                <button
                  type="button"
                  className={`dt-pill ${marketSubTab === 'friends' ? 'is-active' : ''}`}
                  onClick={() => setMarketSubTab('friends')}
                >
                  Clubes de Amigos
                </button>
                <button
                  type="button"
                  className={`dt-pill ${marketSubTab === 'inbox' ? 'is-active' : ''}`}
                  onClick={() => setMarketSubTab('inbox')}
                >
                  Bandeja ({incomingHumanOffers.length})
                </button>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            {marketSubTab === 'ai' && (
              <>
                <input
                  type="text"
                  className="dt-input"
                  style={{ maxWidth: '280px', marginBottom: '12px' }}
                  placeholder="Buscar jugador o club..."
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                />
                <div className="dt-table-wrap">
                  <table className="dt-table">
                    <thead>
                      <tr>
                        <th>Jugador</th>
                        <th>Pos</th>
                        <th>Club</th>
                        <th>OVR</th>
                        <th>Precio</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMarket.map((p) => {
                        const price = Math.round(p.value * 11.5) / 10;
                        return (
                          <tr key={`${p.clubId}-${p.id}`}>
                            <td>
                              <strong>{p.name}</strong>
                            </td>
                            <td>
                              <Badge variant="felt">{p.role || POS_LABELS[p.pos]}</Badge>
                            </td>
                            <td>{p.clubName}</td>
                            <td className="mono-num">{p.ovr}</td>
                            <td className="mono-num">€{price.toFixed(1)}M</td>
                            <td>
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={myClub.budget < price}
                                onClick={() =>
                                  onAction('buy_player', {
                                    sellerClubId: p.clubId,
                                    targetPlayerId: p.id,
                                    offerAmount: price,
                                  })
                                }
                              >
                                <ArrowLeftRight size={14} />
                                <span>Fichar</span>
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {marketSubTab === 'friends' && (
              <div className="odt-friends-market">
                {(gameState.humanClubsPool || []).length === 0 ? (
                  <p className="dt-muted">Todavía no hay otros clubes dirigidos por jugadores humanos.</p>
                ) : (
                  (gameState.humanClubsPool || []).map((club) => (
                    <div key={club.id} style={{ marginBottom: '16px' }}>
                      <h4 className="dt-subhead">
                        {club.name} ({ownerNameByClub[club.id] || 'DT'})
                      </h4>
                      <div className="dt-table-wrap">
                        <table className="dt-table">
                          <thead>
                            <tr>
                              <th>Jugador</th>
                              <th>Pos</th>
                              <th>OVR</th>
                              <th>Valor</th>
                              <th>Oferta (€M)</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {club.players.slice(0, 22).map((p) => {
                              const key = `${club.id}-${p.id}`;
                              const val =
                                friendOfferAmounts[key] ??
                                String(Math.round(p.value * 10.5) / 10);
                              const alreadySent = outgoingHumanOffers.some(
                                (o) => o.toClubId === club.id && o.playerId === p.id
                              );
                              return (
                                <tr key={key}>
                                  <td>
                                    <strong>{p.name}</strong>
                                  </td>
                                  <td>
                                    <Badge variant="felt">{p.role || POS_LABELS[p.pos]}</Badge>
                                  </td>
                                  <td className="mono-num">{p.ovr}</td>
                                  <td className="mono-num">€{p.value.toFixed(1)}M</td>
                                  <td>
                                    <input
                                      type="number"
                                      step="0.1"
                                      min="0.2"
                                      className="dt-input"
                                      style={{ maxWidth: '90px' }}
                                      value={val}
                                      onChange={(e) =>
                                        setFriendOfferAmounts((prev) => ({
                                          ...prev,
                                          [key]: e.target.value,
                                        }))
                                      }
                                    />
                                  </td>
                                  <td>
                                    <Button
                                      variant="gold"
                                      size="sm"
                                      disabled={alreadySent || myClub.budget < Number(val)}
                                      onClick={() =>
                                        onAction('propose_human_transfer', {
                                          targetClubId: club.id,
                                          targetPlayerId: p.id,
                                          offerAmount: Number(val),
                                        })
                                      }
                                    >
                                      <span>{alreadySent ? 'Enviada' : 'Ofertar'}</span>
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {marketSubTab === 'inbox' && (
              <div className="odt-inbox">
                <h4 className="dt-subhead">Ofertas Recibidas</h4>
                {incomingHumanOffers.length === 0 ? (
                  <p className="dt-muted">No tenés ofertas de otros jugadores.</p>
                ) : (
                  <div className="dt-incoming-grid" style={{ marginBottom: '16px' }}>
                    {incomingHumanOffers.map((o) => (
                      <div key={o.id} className="dt-incoming-card">
                        <div className="dt-row-between">
                          <strong>{o.playerName}</strong>
                          <Badge variant="gold">€{o.fee.toFixed(1)}M</Badge>
                        </div>
                        <p className="dt-muted" style={{ fontSize: '0.84rem' }}>
                          {o.fromClubName} quiere ficharlo ({o.playerRole} · OVR {o.playerOvr})
                        </p>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <Button
                            variant="felt"
                            size="sm"
                            onClick={() =>
                              onAction('respond_human_transfer', { offerId: o.id, accept: true })
                            }
                          >
                            Aceptar venta
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              onAction('respond_human_transfer', { offerId: o.id, accept: false })
                            }
                          >
                            Rechazar
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {outgoingHumanOffers.length > 0 && (
                  <>
                    <h4 className="dt-subhead">Ofertas Enviadas</h4>
                    <div className="dt-incoming-grid">
                      {outgoingHumanOffers.map((o) => (
                        <div key={o.id} className="dt-incoming-card">
                          <div className="dt-row-between">
                            <strong>{o.playerName}</strong>
                            <Badge variant="default">€{o.fee.toFixed(1)}M</Badge>
                          </div>
                          <p className="dt-muted" style={{ fontSize: '0.84rem' }}>
                            Enviada a {o.toClubName}
                          </p>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onAction('cancel_human_transfer', { offerId: o.id })}
                          >
                            Cancelar oferta
                          </Button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
