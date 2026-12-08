import { useEffect } from 'react';
import { Award, Home, Play, RotateCcw, Settings2, Trophy } from 'lucide-react';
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

export function ScoreboardScreen({
  isFinal,
  roundNumber,
  totalRounds,
  players,
  roundHistory,
  onNextRound,
  onRematch,
  onBackToSetup,
  onBackToHub,
}) {
  const standings = [...players]
    .map((player) => {
      const total = roundHistory.reduce(
        (acc, round) => acc + (round.totalsByPlayer[player.id] ?? 0),
        0
      );
      const lastRoundPoints =
        roundHistory.length > 0
          ? roundHistory[roundHistory.length - 1].totalsByPlayer[player.id] ?? 0
          : 0;
      return {
        ...player,
        total,
        lastRoundPoints,
      };
    })
    .sort((a, b) => b.total - a.total);

  const topScore = standings[0]?.total ?? 0;
  const winners = standings.filter((p) => p.total === topScore);

  useEffect(() => {
    if (isFinal) {
      playWin();
    }
  }, [isFinal]);

  return (
    <div className="tf-scoreboard-wrap">
      {isFinal && (
        <Card variant="felt" className="tf-podium-hero">
          <div className="tf-podium-hero__content">
            <div className="tf-podium-trophy" aria-hidden="true">
              <Trophy size={36} />
            </div>
            <Badge variant="gold">Partida finalizada · {totalRounds} rondas</Badge>
            <h2 className="tf-podium-title">
              {winners.length > 1
                ? `¡Empate en la cima: ${winners.map((w) => w.name).join(' y ')}!`
                : `¡Ganó ${winners[0]?.name}!`}
            </h2>
            <p className="tf-podium-sub">
              Puntaje máximo alcanzado:{' '}
              <strong className="mono-num">{topScore} puntos</strong>
            </p>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="tf-section-head">
            <div>
              <CardTitle>
                {isFinal
                  ? 'Tabla final de posiciones'
                  : `Tabla tras la ronda ${roundNumber} de ${totalRounds}`}
              </CardTitle>
              <CardSubtitle>
                Puntaje acumulado y desglose por letra jugada.
              </CardSubtitle>
            </div>
            {!isFinal && (
              <Badge variant="felt">
                Quedan {totalRounds - roundNumber}{' '}
                {totalRounds - roundNumber === 1 ? 'ronda' : 'rondas'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardBody>
          <div className="tf-table-scroll">
            <table className="tf-standings-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Jugador</th>
                  {roundHistory.map((round) => (
                    <th key={round.roundNumber} scope="col" className="is-num">
                      R{round.roundNumber} ({round.letter})
                    </th>
                  ))}
                  <th scope="col" className="is-num">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {standings.map((player, index) => (
                  <tr
                    key={player.id}
                    className={index === 0 && isFinal ? 'is-leader' : ''}
                  >
                    <td>
                      <span className={`tf-rank-pill rank-${index + 1}`}>
                        {index === 0 ? <Award size={14} aria-hidden="true" /> : null}
                        <span>{index + 1}°</span>
                      </span>
                    </td>
                    <td className="tf-standings-name">
                      <span>{player.name}</span>
                      {!isFinal && (
                        <span className="tf-delta mono-num">
                          +{player.lastRoundPoints}
                        </span>
                      )}
                    </td>
                    {roundHistory.map((round) => (
                      <td key={round.roundNumber} className="is-num mono-num">
                        {round.totalsByPlayer[player.id] ?? 0}
                      </td>
                    ))}
                    <td className="is-num mono-num tf-standings-total">
                      {player.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="tf-scoreboard-actions">
            {!isFinal ? (
              <Button variant="primary" size="lg" onClick={onNextRound}>
                <Play size={19} />
                <span>Siguiente ronda ({roundNumber + 1} de {totalRounds})</span>
              </Button>
            ) : (
              <>
                <Button variant="primary" size="lg" onClick={onRematch}>
                  <RotateCcw size={18} />
                  <span>Jugar revancha</span>
                </Button>
                <Button variant="secondary" size="md" onClick={onBackToSetup}>
                  <Settings2 size={17} />
                  <span>Cambiar configuración</span>
                </Button>
              </>
            )}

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
