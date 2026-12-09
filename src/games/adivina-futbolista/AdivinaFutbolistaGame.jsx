import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Copy,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  Search,
  Send,
  Trophy,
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
import { loadAllCountriesData } from '../dt-liga/data/leagueLoader';
import {
  buildShareEmojiText,
  evaluatePlayerGuess,
  flattenCountriesToPlayers,
  getSecretCandidates,
  normalizeSearch,
  pickDailyPlayer,
} from './engine/futbolistaEngine';
import {
  fetchDailyLeaderboard,
  getTodayDateKey,
  readLocalDailyState,
  saveLocalDailyState,
  submitDailyResult,
} from '../../lib/dailyClient';
import { playTick, playWin } from '../../lib/sound';
import './AdivinaFutbolistaGame.css';

const MAX_ATTEMPTS = 6;
const DAILY_GAME_ID = 'adivina-futbolista';

export function AdivinaFutbolistaGame({
  authUser = null,
  defaultPlayerName = '',
}) {
  const [allPlayers, setAllPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [mode, setMode] = useState('daily'); // 'daily' | 'infinite'
  const [region, setRegion] = useState('all'); // 'all' | 'america' | 'europe'
  const [searchText, setSearchText] = useState('');

  const [dailyGuesses, setDailyGuesses] = useState([]);
  const [dailyPosted, setDailyPosted] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rankName, setRankName] = useState(defaultPlayerName || '');
  const [rankBusy, setRankBusy] = useState(false);
  const [rankError, setRankError] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  const [infiniteTarget, setInfiniteTarget] = useState(null);
  const [infiniteGuesses, setInfiniteGuesses] = useState([]);
  const [streak, setStreak] = useState(0);

  const dateKey = useMemo(() => getTodayDateKey(), []);

  useEffect(() => {
    if (defaultPlayerName && !rankName) {
      setRankName(defaultPlayerName);
    }
  }, [defaultPlayerName, rankName]);

  useEffect(() => {
    let active = true;
    loadAllCountriesData()
      .then((countries) => {
        if (!active) return;
        const flat = flattenCountriesToPlayers(countries);
        setAllPlayers(flat);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('No se pudo cargar el catálogo de futbolistas.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dailyCandidates = useMemo(
    () => getSecretCandidates(allPlayers, { region: 'all' }),
    [allPlayers]
  );

  const infiniteCandidates = useMemo(
    () => getSecretCandidates(allPlayers, { region }),
    [allPlayers, region]
  );

  const dailyTarget = useMemo(
    () => pickDailyPlayer(dailyCandidates, dateKey),
    [dailyCandidates, dateKey]
  );

  // Hidratar estado del reto diario desde localStorage + ranking desde Supabase
  useEffect(() => {
    if (!dailyTarget) return;
    const saved = readLocalDailyState(DAILY_GAME_ID, dateKey);
    if (saved && Array.isArray(saved.guessIds)) {
      const hydrated = saved.guessIds
        .map((id) => allPlayers.find((p) => p.id === id))
        .filter(Boolean)
        .map((p) => evaluatePlayerGuess(p, dailyTarget));
      setDailyGuesses(hydrated);
      setDailyPosted(Boolean(saved.posted));
    }
    fetchDailyLeaderboard(dateKey, DAILY_GAME_ID).then(setLeaderboard);
  }, [allPlayers, dailyTarget, dateKey]);

  const startInfiniteRound = (pool = infiniteCandidates) => {
    if (!pool.length) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setInfiniteTarget(picked);
    setInfiniteGuesses([]);
    setSearchText('');
  };

  useEffect(() => {
    if (mode === 'infinite' && infiniteCandidates.length > 0 && !infiniteTarget) {
      startInfiniteRound(infiniteCandidates);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, infiniteCandidates]);

  const activeTarget = mode === 'daily' ? dailyTarget : infiniteTarget;
  const activeGuesses = mode === 'daily' ? dailyGuesses : infiniteGuesses;

  const won = activeGuesses.some((g) => g.isExactPlayer);
  const lost = !won && activeGuesses.length >= MAX_ATTEMPTS;
  const finished = won || lost;

  const usedIds = useMemo(
    () => new Set(activeGuesses.map((g) => g.guess.id)),
    [activeGuesses]
  );

  const suggestions = useMemo(() => {
    const q = normalizeSearch(searchText);
    if (q.length < 2 || finished) return [];
    const tokens = q.split(' ').filter(Boolean);
    return allPlayers
      .filter((p) => !usedIds.has(p.id))
      .filter((p) => tokens.every((t) => p.searchKey.includes(t)))
      .slice(0, 8);
  }, [allPlayers, searchText, usedIds, finished]);

  const handlePickPlayer = (player) => {
    if (!activeTarget || finished || usedIds.has(player.id)) return;
    const ev = evaluatePlayerGuess(player, activeTarget);
    playTick();

    if (mode === 'daily') {
      const next = [...dailyGuesses, ev];
      setDailyGuesses(next);
      saveLocalDailyState(DAILY_GAME_ID, dateKey, {
        guessIds: next.map((item) => item.guess.id),
        posted: dailyPosted,
      });
      if (ev.isExactPlayer) playWin();
    } else {
      const next = [...infiniteGuesses, ev];
      setInfiniteGuesses(next);
      if (ev.isExactPlayer) {
        setStreak((s) => s + 1);
        playWin();
      } else if (next.length >= MAX_ATTEMPTS) {
        setStreak(0);
      }
    }
    setSearchText('');
  };

  const handleCopyShare = async () => {
    const text = buildShareEmojiText(dailyGuesses, dateKey, won);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // Ignorar si clipboard falla
    }
  };

  const handleSubmitLeaderboard = async (event) => {
    event.preventDefault();
    if (!finished || dailyPosted) return;
    setRankError('');
    setRankBusy(true);
    try {
      const score = won ? Math.max(20, 120 - (dailyGuesses.length - 1) * 15) : 0;
      await submitDailyResult({
        challengeDate: dateKey,
        gameId: DAILY_GAME_ID,
        playerName: rankName,
        userId: authUser?.id || null,
        won,
        attempts: dailyGuesses.length,
        score,
      });
      setDailyPosted(true);
      saveLocalDailyState(DAILY_GAME_ID, dateKey, {
        guessIds: dailyGuesses.map((item) => item.guess.id),
        posted: true,
      });
      const updated = await fetchDailyLeaderboard(dateKey, DAILY_GAME_ID);
      setLeaderboard(updated);
    } catch (err) {
      setRankError(err?.message || 'No se pudo enviar tu puntaje.');
    } finally {
      setRankBusy(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardBody>Cargando base de futbolistas reales de 13 ligas...</CardBody>
      </Card>
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardBody>{loadError}</CardBody>
      </Card>
    );
  }

  return (
    <div className="af-wrap">
      <Card variant="felt" className="af-hero">
        <div className="af-hero__top">
          <div>
            <Badge variant="gold">13 Ligas Reales · {allPlayers.length.toLocaleString()} jugadores</Badge>
            <h1 className="af-hero__title">Adiviná el Futbolista</h1>
            <p className="af-hero__sub">
              Tenés {MAX_ATTEMPTS} intentos para descubrir al jugador secreto comparando
              nacionalidad, liga, club, posición, edad y valoración.
            </p>
          </div>

          <div className="af-mode-tabs">
            <button
              type="button"
              className={`af-mode-tab ${mode === 'daily' ? 'is-active' : ''}`}
              onClick={() => setMode('daily')}
            >
              <Calendar size={16} />
              <span>Reto Diario</span>
            </button>
            <button
              type="button"
              className={`af-mode-tab ${mode === 'infinite' ? 'is-active' : ''}`}
              onClick={() => setMode('infinite')}
            >
              <InfinityIcon size={16} />
              <span>Modo Infinito</span>
            </button>
          </div>
        </div>
      </Card>

      {mode === 'infinite' && (
        <div className="af-controls-bar">
          <div className="af-pills">
            {[
              { v: 'all', l: 'Todas las ligas' },
              { v: 'america', l: 'América' },
              { v: 'europe', l: 'Europa' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                className={`af-pill ${region === opt.v ? 'is-active' : ''}`}
                onClick={() => {
                  setRegion(opt.v);
                  const nextPool = getSecretCandidates(allPlayers, { region: opt.v });
                  startInfiniteRound(nextPool);
                }}
              >
                {opt.l}
              </button>
            ))}
          </div>

          <Badge variant="gold">
            <Flame size={14} aria-hidden="true" />
            <span>Racha actual: {streak}</span>
          </Badge>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="af-board-head">
            <div>
              <CardTitle>
                {mode === 'daily'
                  ? `Futbolista del Día (${dateKey})`
                  : 'Partida libre'}
              </CardTitle>
              <CardSubtitle>
                Intento {Math.min(activeGuesses.length + (finished ? 0 : 1), MAX_ATTEMPTS)} de{' '}
                {MAX_ATTEMPTS} · 🟩 Exacto · 🟨 Cerca (±2 años/OVR o misma línea/continente)
              </CardSubtitle>
            </div>
            <Badge variant={won ? 'success' : lost ? 'danger' : 'felt'}>
              {won
                ? `¡Acertado en ${activeGuesses.length}!`
                : lost
                  ? 'Sin intentos'
                  : `${MAX_ATTEMPTS - activeGuesses.length} restantes`}
            </Badge>
          </div>
        </CardHeader>
        <CardBody>
          {!finished && (
            <div className="af-search-box">
              <div className="af-search-input-wrap">
                <Search size={18} className="af-search-icon" aria-hidden="true" />
                <input
                  type="text"
                  className="af-search-input"
                  value={searchText}
                  placeholder="Escribí un apellido o club (ej: Messi, Boca, Real Madrid)..."
                  onChange={(e) => setSearchText(e.target.value)}
                />
              </div>

              {suggestions.length > 0 && (
                <ul className="af-suggestions" role="listbox">
                  {suggestions.map((player) => (
                    <li key={player.id}>
                      <button
                        type="button"
                        className="af-suggestion-btn"
                        onClick={() => handlePickPlayer(player)}
                      >
                        <span className="af-suggestion-main">
                          <strong>{player.name}</strong>
                          <span className="af-suggestion-meta">
                            {player.countryFlag} {player.clubName} · {player.role} · {player.ovr} OVR
                          </span>
                        </span>
                        <Badge variant="default">{player.nat}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeGuesses.length > 0 && (
            <div className="af-table-scroll">
              <table className="af-grid-table">
                <thead>
                  <tr>
                    <th>Futbolista</th>
                    <th>Nac.</th>
                    <th>Liga</th>
                    <th>Club</th>
                    <th>Pos.</th>
                    <th>Edad</th>
                    <th>Media</th>
                  </tr>
                </thead>
                <tbody>
                  {activeGuesses.map((row) => (
                    <tr key={row.guess.id}>
                      <td className="af-player-cell">{row.guess.name}</td>
                      <td>
                        <span className={`af-cell is-${row.cells.nat.status}`}>
                          {row.cells.nat.label}
                        </span>
                      </td>
                      <td>
                        <span className={`af-cell is-${row.cells.league.status}`}>
                          {row.cells.league.label}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`af-cell is-${row.cells.club.status}`}
                          title={row.cells.club.full}
                        >
                          {row.cells.club.label}
                        </span>
                      </td>
                      <td>
                        <span className={`af-cell is-${row.cells.pos.status}`}>
                          {row.cells.pos.label}
                        </span>
                      </td>
                      <td>
                        <span className={`af-cell is-${row.cells.age.status}`}>
                          {row.cells.age.label}
                          {row.cells.age.dir === 'up' && <ArrowUp size={13} />}
                          {row.cells.age.dir === 'down' && <ArrowDown size={13} />}
                        </span>
                      </td>
                      <td>
                        <span className={`af-cell is-${row.cells.ovr.status}`}>
                          {row.cells.ovr.label}
                          {row.cells.ovr.dir === 'up' && <ArrowUp size={13} />}
                          {row.cells.ovr.dir === 'down' && <ArrowDown size={13} />}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {finished && activeTarget && (
            <div className={`af-result-box ${won ? 'is-won' : 'is-lost'}`}>
              <div>
                <Badge variant={won ? 'success' : 'danger'}>
                  {won ? '¡Lo adivinaste!' : 'Se terminaron los intentos'}
                </Badge>
                <h3 className="af-result-title">
                  {activeTarget.countryFlag} {activeTarget.name}
                </h3>
                <p className="af-result-meta">
                  {activeTarget.clubName} ({activeTarget.leagueName}) · {activeTarget.nat} ·{' '}
                  {activeTarget.role} · {activeTarget.age} años · {activeTarget.ovr} OVR
                </p>
              </div>

              <div className="af-result-actions">
                {mode === 'daily' ? (
                  <Button variant="primary" size="md" onClick={handleCopyShare}>
                    {copiedShare ? <Check size={17} /> : <Copy size={17} />}
                    <span>
                      {copiedShare ? '¡Copiado para WhatsApp!' : 'Compartir resultado'}
                    </span>
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => startInfiniteRound(infiniteCandidates)}
                  >
                    <RotateCcw size={17} />
                    <span>Siguiente futbolista</span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {mode === 'daily' && (
        <div className="af-daily-grid">
          {finished && !dailyPosted && (
            <Card>
              <CardHeader>
                <CardTitle>Sumate al Ranking de Hoy</CardTitle>
                <CardSubtitle>
                  Guardá tu resultado en el tablero global de {dateKey}.
                </CardSubtitle>
              </CardHeader>
              <CardBody>
                <form className="af-rank-form" onSubmit={handleSubmitLeaderboard}>
                  <input
                    type="text"
                    maxLength={24}
                    className="af-search-input"
                    value={rankName}
                    placeholder="Tu nombre o apodo..."
                    onChange={(e) => setRankName(e.target.value)}
                  />
                  {rankError && <p className="af-rank-error">{rankError}</p>}
                  <Button
                    type="submit"
                    variant="felt"
                    size="md"
                    disabled={rankBusy || !rankName.trim()}
                  >
                    <Send size={16} />
                    <span>{rankBusy ? 'Publicando...' : 'Publicar puntaje'}</span>
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div className="af-board-head">
                <div>
                  <CardTitle>
                    <Trophy size={18} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Ranking del Día ({dateKey})
                  </CardTitle>
                  <CardSubtitle>Mejores puntajes registrados hoy en Supabase.</CardSubtitle>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              {leaderboard.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
                  Todavía no hay puntajes publicados hoy. ¡Sé el primero!
                </p>
              ) : (
                <ul className="af-leader-list" role="list">
                  {leaderboard.map((item, idx) => (
                    <li key={item.id} className="af-leader-item">
                      <span>
                        <strong>#{idx + 1}</strong> {item.player_name}
                      </span>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <Badge variant={item.won ? 'success' : 'default'}>
                          {item.won ? `${item.attempts}/6` : 'X/6'}
                        </Badge>
                        <strong className="mono-num">{item.score} pts</strong>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
