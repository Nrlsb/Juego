import { useEffect } from 'react';
import { Award, Check, Home, RotateCcw, Settings2, Trophy, X } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { playWin } from '../../../lib/sound';

const MODE_LABELS = {
  clues: 'Cine Pistas',
  blitz: 'Ráfaga de Emojis',
  mimica: 'Mímica en Grupo',
};

export function ScoreboardScreen({
  mode,
  players,
  history,
  onRematch,
  onBackToSetup,
  onBackToHub,
}) {
  useEffect(() => {
    playWin();
  }, []);

  const isSolo = players.length === 1;

  const standings = isSolo
    ? []
    : [...players]
        .map((player) => {
          const total = history
            .filter((entry) => entry.playerId === player.id)
            .reduce((acc, entry) => acc + (entry.points || 0), 0);
          return { ...player, total };
        })
        .sort((a, b) => b.total - a.total);

  const soloTotal = history.reduce((acc, entry) => acc + (entry.points || 0), 0);
  const soloHits =
    mode === 'clues'
      ? history.filter((entry) => entry.guessed).length
      : history.reduce((acc, entry) => acc + (entry.hitsCount || 0), 0);

  const topScore = standings[0]?.total ?? 0;
  const winners = standings.filter((p) => p.total === topScore);

  const flatMovies =
    mode === 'clues'
      ? history
      : history.flatMap((turn) =>
          (turn.playedMovies || []).map((m) => ({
            ...m,
            playerName: turn.playerName,
          }))
        );

  return (
    <div className="ap-scoreboard-wrap">
      <Card variant="felt" className="ap-podium-hero">
        <div className="ap-podium-hero__content">
          <div className="ap-podium-trophy" aria-hidden="true">
            <Trophy size={34} />
          </div>
          <Badge variant="gold">
            {MODE_LABELS[mode] || 'Adiviná la Película'}
            {isSolo ? ' · Solitario' : ''}
          </Badge>
          <h2 className="ap-podium-title">
            {isSolo
              ? mode === 'clues'
                ? `Adivinaste ${soloHits} de ${history.length}`
                : `Lograste ${soloHits} aciertos en ráfaga`
              : winners.length > 1
                ? `¡Empate en la cima: ${winners.map((w) => w.name).join(' y ')}!`
                : `¡Ganó ${winners[0]?.name}!`}
          </h2>
          <p className="ap-podium-sub">
            Puntaje final:{' '}
            <strong className="mono-num">
              {isSolo ? soloTotal : topScore} puntos
            </strong>
          </p>
        </div>
      </Card>

      {!isSolo && (
        <Card>
          <CardHeader>
            <CardTitle>Posiciones finales</CardTitle>
            <CardSubtitle>Puntaje acumulado durante toda la función.</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="ap-table-scroll">
              <table className="ap-standings-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Jugador</th>
                    <th scope="col" className="is-num">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((player, index) => (
                    <tr key={player.id} className={index === 0 ? 'is-leader' : ''}>
                      <td>
                        <span className={`ap-rank-pill rank-${index + 1}`}>
                          {index === 0 && <Award size={14} aria-hidden="true" />}
                          <span>{index + 1}°</span>
                        </span>
                      </td>
                      <td className="ap-standings-name">{player.name}</td>
                      <td className="is-num mono-num ap-standings-total">
                        {player.total} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Cartelera de la partida</CardTitle>
          <CardSubtitle>Repaso de las películas que aparecieron en la mesa.</CardSubtitle>
        </CardHeader>
        <CardBody>
          <ul className="ap-history-list" role="list">
            {flatMovies.map((item, idx) => (
              <li key={`${item.movieId}-${idx}`} className="ap-history-item">
                <div>
                  <span aria-hidden="true">{item.emojis} </span>
                  {!isSolo && <strong>{item.playerName}: </strong>}
                  <span>{item.movieTitle}</span>{' '}
                  <span className="ap-history-meta">({item.movieYear})</span>
                </div>
                <Badge variant={item.guessed ? 'success' : 'danger'}>
                  {item.guessed ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      <span>+{item.points} pts</span>
                    </>
                  ) : (
                    <>
                      <X size={13} aria-hidden="true" />
                      <span>0 pts</span>
                    </>
                  )}
                </Badge>
              </li>
            ))}
          </ul>

          <div className="ap-scoreboard-actions">
            <Button variant="primary" size="lg" onClick={onRematch}>
              <RotateCcw size={18} />
              <span>Jugar revancha</span>
            </Button>
            <Button variant="secondary" size="md" onClick={onBackToSetup}>
              <Settings2 size={17} />
              <span>Cambiar configuración</span>
            </Button>
            <Button variant="ghost" size="md" onClick={onBackToHub}>
              <Home size={17} />
              <span>Volver al Salón</span>
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
