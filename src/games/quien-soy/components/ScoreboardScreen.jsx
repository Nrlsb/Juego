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

  const isSolo = mode === 'solo';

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
  const soloHits = history.filter((entry) => entry.guessed).length;
  const soloBestStreak = history.reduce(
    (acc, entry) => {
      const next = entry.guessed ? acc.current + 1 : 0;
      return { current: next, best: Math.max(acc.best, next) };
    },
    { current: 0, best: 0 }
  ).best;
  const soloTotalQuestions = history.reduce(
    (acc, entry) => acc + (entry.questionsAsked || 0),
    0
  );
  const soloTotalHints = history.reduce(
    (acc, entry) => acc + (entry.hintsUsed || 0),
    0
  );

  const topScore = standings[0]?.total ?? 0;
  const winners = standings.filter((p) => p.total === topScore);

  return (
    <div className="qs-scoreboard-wrap">
      <Card variant="felt" className="qs-podium-hero">
        <div className="qs-podium-hero__content">
          <div className="qs-podium-trophy" aria-hidden="true">
            <Trophy size={34} />
          </div>
          <Badge variant="gold">
            {isSolo
              ? `Modo Adivinador · ${history.length} tarjetas`
              : mode === 'blitz'
                ? 'Ráfaga contrarreloj'
                : 'Modo Clásico'}
          </Badge>
          <h2 className="qs-podium-title">
            {isSolo
              ? `Adivinaste ${soloHits} de ${history.length}`
              : winners.length > 1
                ? `¡Empate en la cima: ${winners.map((w) => w.name).join(' y ')}!`
                : `¡Ganó ${winners[0]?.name}!`}
          </h2>
          <p className="qs-podium-sub">
            Puntaje final:{' '}
            <strong className="mono-num">
              {isSolo ? soloTotal : topScore} puntos
            </strong>
          </p>
        </div>
      </Card>

      {isSolo && (
        <div className="qs-solo-stats-grid">
          <div className="qs-solo-stat-box">
            <span className="qs-solo-stat-label">Aciertos</span>
            <strong className="qs-solo-stat-value mono-num">
              {soloHits}/{history.length}
            </strong>
          </div>
          <div className="qs-solo-stat-box">
            <span className="qs-solo-stat-label">Mejor racha</span>
            <strong className="qs-solo-stat-value mono-num">{soloBestStreak}</strong>
          </div>
          <div className="qs-solo-stat-box">
            <span className="qs-solo-stat-label">Preguntas hechas</span>
            <strong className="qs-solo-stat-value mono-num">{soloTotalQuestions}</strong>
          </div>
          <div className="qs-solo-stat-box">
            <span className="qs-solo-stat-label">Pistas usadas</span>
            <strong className="qs-solo-stat-value mono-num">{soloTotalHints}</strong>
          </div>
        </div>
      )}

      {!isSolo && (
        <Card>
          <CardHeader>
            <CardTitle>Posiciones finales</CardTitle>
            <CardSubtitle>Puntaje acumulado durante toda la partida.</CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="qs-table-scroll">
              <table className="qs-standings-table">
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
                        <span className={`qs-rank-pill rank-${index + 1}`}>
                          {index === 0 && <Award size={14} aria-hidden="true" />}
                          <span>{index + 1}°</span>
                        </span>
                      </td>
                      <td className="qs-standings-name">{player.name}</td>
                      <td className="is-num mono-num qs-standings-total">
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
          <CardTitle>Resumen de tarjetas jugadas</CardTitle>
          <CardSubtitle>Repaso de los personajes que salieron en la mesa.</CardSubtitle>
        </CardHeader>
        <CardBody>
          {mode === 'blitz' ? (
            <ul className="qs-history-list" role="list">
              {history.map((turn, idx) => (
                <li key={idx} className="qs-history-item">
                  <div>
                    <strong>{turn.playerName}</strong> ·{' '}
                    <span>{turn.hitsCount} aciertos</span>
                  </div>
                  <Badge variant="gold">+{turn.points} pts</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="qs-history-list" role="list">
              {history.map((item, idx) => (
                <li key={idx} className="qs-history-item">
                  <div>
                    {!isSolo && <strong>{item.playerName}: </strong>}
                    <span>{item.cardName}</span>{' '}
                    <span className="qs-history-cat">
                      ({item.categoryLabel}
                      {isSolo && item.questionsAsked !== undefined
                        ? ` · ${item.questionsAsked} preg. · ${item.hintsUsed || 0} pistas`
                        : ''}
                      )
                    </span>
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
          )}

          <div className="qs-scoreboard-actions">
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
