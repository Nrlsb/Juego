import { useEffect } from 'react';
import { Award, Home, RotateCcw, Settings2, Trophy } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { calculateNetWorth } from '../engine/rules';
import { TokenArtwork } from './MonopolyArt';
import { playWin } from '../../../lib/sound';

export function GameOverScreen({
  players,
  propertiesState,
  endReason,
  onRematch,
  onBackToSetup,
  onBackToHub,
}) {
  useEffect(() => {
    playWin();
  }, []);

  const standings = [...players]
    .map((player) => ({
      ...player,
      netWorth: calculateNetWorth(player, propertiesState),
    }))
    .sort((a, b) => {
      if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
      return b.netWorth - a.netWorth;
    });

  const winner = standings[0];

  return (
    <div className="mp-gameover-wrap">
      <Card variant="felt" className="mp-podium-hero">
        <div className="mp-confetti" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="mp-podium-hero__content">
          <div className="mp-podium-trophy" aria-hidden="true">
            <Trophy size={34} />
          </div>
          <Badge variant="gold">{endReason}</Badge>
          <h2 className="mp-podium-title">¡Ganó {winner?.name}!</h2>
          <p className="mp-podium-sub">
            Patrimonio total alcanzado:{' '}
            <strong className="mono-num">${winner?.netWorth ?? 0}</strong>
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Clasificación final</CardTitle>
          <CardSubtitle>
            Patrimonio calculado con efectivo, propiedades y edificios.
          </CardSubtitle>
        </CardHeader>
        <CardBody>
          <div className="mp-table-scroll">
            <table className="mp-standings-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Jugador</th>
                  <th scope="col" className="is-num">
                    Efectivo
                  </th>
                  <th scope="col" className="is-num">
                    Patrimonio
                  </th>
                </tr>
              </thead>
              <tbody>
                {standings.map((player, idx) => (
                  <tr key={player.id} className={idx === 0 ? 'is-leader' : ''}>
                    <td>
                      <span className={`mp-rank-pill rank-${idx + 1}`}>
                        {idx === 0 && <Award size={14} aria-hidden="true" />}
                        <span>{idx + 1}°</span>
                      </span>
                    </td>
                    <td className="mp-standings-name">
                      <span
                        className="mp-standings-token"
                        style={{ backgroundColor: player.token?.color || '#183A30' }}
                        aria-hidden="true"
                      >
                        <TokenArtwork tokenId={player.token?.id} size={14} />
                      </span>
                      <span>{player.name}</span>
                      {player.bankrupt && <Badge variant="danger">Bancarrota</Badge>}
                    </td>
                    <td className="is-num mono-num">${player.money}</td>
                    <td className="is-num mono-num mp-standings-total">
                      ${player.netWorth}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mp-gameover-actions">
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
