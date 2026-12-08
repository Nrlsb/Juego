import { Check, X, ArrowRight, Bot, User, Copy } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  CardSubtitle,
  CardTitle,
} from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';

function renderStatusBadge(cell) {
  if (cell.status === 'unique') {
    return (
      <Badge variant="success">
        <Check size={13} aria-hidden="true" />
        <span>+10 Única</span>
      </Badge>
    );
  }
  if (cell.status === 'repeated') {
    return (
      <Badge variant="warn">
        <Copy size={13} aria-hidden="true" />
        <span>+5 Repetida</span>
      </Badge>
    );
  }
  if (cell.status === 'rejected') {
    return (
      <Badge variant="danger">
        <X size={13} aria-hidden="true" />
        <span>0 Rechazada</span>
      </Badge>
    );
  }
  if (cell.status === 'invalid') {
    return (
      <Badge variant="danger">
        <X size={13} aria-hidden="true" />
        <span>0 Otra letra</span>
      </Badge>
    );
  }
  return <Badge variant="default">0 Vacía</Badge>;
}

export function ReviewScreen({
  roundNumber,
  totalRounds,
  letter,
  players,
  categories,
  roundScoring,
  manualOverrides,
  onToggleOverride,
  onConfirmRound,
}) {
  const { cells, totalsByPlayer } = roundScoring;

  return (
    <div className="tf-review-wrap">
      <Card variant="felt" className="tf-review-banner">
        <div className="tf-review-banner__inner">
          <div>
            <div className="tf-review-banner__badges">
              <Badge variant="gold">
                Ronda {roundNumber} de {totalRounds}
              </Badge>
              <Badge variant="default">Letra {letter}</Badge>
            </div>
            <h2 className="tf-review-banner__title">Revisión de la mesa</h2>
            <p className="tf-review-banner__sub">
              Revisen juntos las respuestas. Pueden aprobar o rechazar cualquiera y los
              puntos (+10 única / +5 repetida) se actualizan al instante.
            </p>
          </div>
          <div className="tf-review-letter-badge" aria-hidden="true">
            {letter}
          </div>
        </div>
      </Card>

      <div className="tf-review-categories">
        {categories.map((category) => (
          <Card key={category.id}>
            <CardHeader>
              <CardTitle as="h3">{category.label}</CardTitle>
              <CardSubtitle>
                Respuestas válidas que empiecen con <strong>{letter}</strong>
              </CardSubtitle>
            </CardHeader>
            <CardBody>
              <div className="tf-review-list">
                {players.map((player) => {
                  const cell = cells[player.id]?.[category.id];
                  const cellKey = `${player.id}:${category.id}`;
                  const hasText = Boolean(cell?.raw);
                  const override = manualOverrides[cellKey];
                  const isApproved = cell?.isValid;

                  return (
                    <div key={player.id} className="tf-review-item">
                      <div className="tf-review-item__player">
                        <span className="tf-review-item__icon" aria-hidden="true">
                          {player.type === 'bot' ? (
                            <Bot size={15} />
                          ) : (
                            <User size={15} />
                          )}
                        </span>
                        <span className="tf-review-item__name">{player.name}</span>
                      </div>

                      <div className="tf-review-item__answer">
                        {hasText ? (
                          <span className="tf-answer-word">{cell.raw}</span>
                        ) : (
                          <span className="tf-answer-empty">— Sin respuesta —</span>
                        )}
                      </div>

                      <div className="tf-review-item__actions">
                        {renderStatusBadge(cell)}

                        {hasText && (
                          <button
                            type="button"
                            className={`tf-judge-btn ${isApproved ? 'is-approved' : 'is-rejected'}`}
                            onClick={() =>
                              onToggleOverride(cellKey, !isApproved, override)
                            }
                            aria-label={
                              isApproved
                                ? `Rechazar respuesta de ${player.name} en ${category.label}`
                                : `Aprobar respuesta de ${player.name} en ${category.label}`
                            }
                          >
                            {isApproved ? (
                              <>
                                <X size={14} aria-hidden="true" />
                                <span>Rechazar</span>
                              </>
                            ) : (
                              <>
                                <Check size={14} aria-hidden="true" />
                                <span>Aprobar</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card className="tf-review-summary">
        <CardBody>
          <div className="tf-review-summary__inner">
            <div className="tf-round-totals">
              {players.map((player) => (
                <div key={player.id} className="tf-round-total-chip">
                  <span className="tf-round-total-chip__name">{player.name}</span>
                  <span className="mono-num tf-round-total-chip__pts">
                    +{totalsByPlayer[player.id] ?? 0} pts
                  </span>
                </div>
              ))}
            </div>

            <Button variant="primary" size="lg" onClick={onConfirmRound}>
              <span>
                {roundNumber < totalRounds
                  ? 'Confirmar ronda y ver tabla'
                  : 'Ver podio final'}
              </span>
              <ArrowRight size={19} />
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
