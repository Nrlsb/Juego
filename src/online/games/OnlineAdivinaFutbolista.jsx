import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Award,
  Eye,
  Home,
  RotateCcw,
  Search,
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
import { loadAllCountriesData } from '../../games/dt-liga/data/leagueLoader';
import {
  flattenCountriesToPlayers,
  normalizeSearch,
} from '../../games/adivina-futbolista/engine/futbolistaEngine';
import '../../games/adivina-futbolista/AdivinaFutbolistaGame.css';

export function OnlineAdivinaFutbolista({
  gameState,
  myPlayerId,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [allPlayers, setAllPlayers] = useState([]);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    loadAllCountriesData()
      .then((countries) => setAllPlayers(flattenCountriesToPlayers(countries)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSearchText('');
  }, [gameState.roundNumber, gameState.roundPhase]);

  const myState = gameState.myRoundState || {
    guesses: [],
    done: false,
    guessed: false,
    roundPoints: 0,
  };

  const usedIds = useMemo(
    () => new Set((myState.guesses || []).map((g) => g.guess.id)),
    [myState.guesses]
  );

  const suggestions = useMemo(() => {
    const q = normalizeSearch(searchText);
    if (q.length < 2 || myState.done || gameState.roundPhase !== 'guessing') {
      return [];
    }
    const tokens = q.split(' ').filter(Boolean);
    return allPlayers
      .filter((p) => !usedIds.has(p.id))
      .filter((p) => tokens.every((t) => p.searchKey.includes(t)))
      .slice(0, 8);
  }, [allPlayers, searchText, usedIds, myState.done, gameState.roundPhase]);

  if (gameState.phase === 'finished') {
    const standings = [...(gameState.playersStatus || [])].sort(
      (a, b) => b.totalPoints - a.totalPoints
    );
    return (
      <div className="af-wrap">
        <Card variant="felt" className="af-hero">
          <Badge variant="gold">
            <Trophy size={14} aria-hidden="true" />
            <span>Torneo finalizado</span>
          </Badge>
          <h2 className="af-hero__title">¡Ganó {standings[0]?.name}!</h2>
          <p className="af-hero__sub">
            Puntaje final: <strong>{standings[0]?.totalPoints ?? 0} pts</strong>
          </p>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Posiciones finales</CardTitle>
          </CardHeader>
          <CardBody>
            <ul className="af-leader-list" role="list">
              {standings.map((p, idx) => (
                <li key={p.id} className="af-leader-item">
                  <span>
                    {idx === 0 && <Award size={15} style={{ marginRight: 6 }} />}
                    <strong>#{idx + 1}</strong> {p.name}
                    {p.id === myPlayerId ? ' (Vos)' : ''}
                  </span>
                  <strong className="mono-num">{p.totalPoints} pts</strong>
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
              {isHost ? (
                <>
                  <Button variant="primary" size="lg" onClick={() => onAction('rematch')}>
                    <RotateCcw size={18} />
                    <span>Jugar revancha</span>
                  </Button>
                  <Button variant="secondary" size="md" onClick={onReturnLobby}>
                    <Home size={17} />
                    <span>Volver al lobby</span>
                  </Button>
                </>
              ) : (
                <Badge variant="gold">Esperando al anfitrión...</Badge>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="af-wrap">
      <div className="af-online-chips">
        {(gameState.playersStatus || []).map((p) => (
          <div key={p.id} className="af-online-chip">
            <span>
              {p.name}
              {p.id === myPlayerId ? ' (Vos)' : ''}
            </span>
            <Badge variant={p.guessed ? 'success' : p.done ? 'danger' : 'gold'}>
              {p.guessed
                ? `+${p.roundPoints}`
                : p.done
                  ? '6/6'
                  : `${p.attempts}/6`}
            </Badge>
            <span className="mono-num">{p.totalPoints} pts</span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="af-board-head">
            <div>
              <CardTitle>
                Futbolista {gameState.roundNumber} de {gameState.totalRounds}
              </CardTitle>
              <CardSubtitle>
                Todos adivinan el mismo futbolista secreto. Quien acierta primero suma bonus.
              </CardSubtitle>
            </div>
            {isHost && gameState.roundPhase === 'guessing' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onAction('force_reveal')}
              >
                <Eye size={15} />
                <span>Revelar ronda</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardBody>
          {!myState.done && gameState.roundPhase === 'guessing' && (
            <div className="af-search-box">
              <div className="af-search-input-wrap">
                <Search size={18} className="af-search-icon" aria-hidden="true" />
                <input
                  type="text"
                  className="af-search-input"
                  value={searchText}
                  placeholder="Buscá un futbolista para probar..."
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
                        onClick={() => {
                          onAction('submit_guess', { playerId: player.id });
                          setSearchText('');
                        }}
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

          {myState.guesses?.length > 0 && (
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
                  {myState.guesses.map((row) => (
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
                        <span className={`af-cell is-${row.cells.club.status}`}>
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

          {gameState.revealedTarget && (
            <div className={`af-result-box ${myState.guessed ? 'is-won' : 'is-lost'}`}>
              <div>
                <Badge variant={myState.guessed ? 'success' : 'gold'}>
                  {myState.guessed
                    ? `¡Sumaste +${myState.roundPoints} pts!`
                    : 'Jugador revelado'}
                </Badge>
                <h3 className="af-result-title">
                  {gameState.revealedTarget.countryFlag} {gameState.revealedTarget.name}
                </h3>
                <p className="af-result-meta">
                  {gameState.revealedTarget.clubName} ({gameState.revealedTarget.leagueName}) ·{' '}
                  {gameState.revealedTarget.role} · {gameState.revealedTarget.ovr} OVR
                </p>
              </div>

              {gameState.roundPhase === 'reveal' && (
                <div>
                  {isHost ? (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => onAction('next_round')}
                    >
                      <span>
                        {gameState.roundNumber < gameState.totalRounds
                          ? 'Siguiente futbolista'
                          : 'Ver podio final'}
                      </span>
                      <ArrowRight size={18} />
                    </Button>
                  ) : (
                    <Badge variant="gold">Esperando al anfitrión...</Badge>
                  )}
                </div>
              )}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
