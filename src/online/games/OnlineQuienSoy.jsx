import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  EyeOff,
  HelpCircle,
  Home,
  Lightbulb,
  RotateCcw,
  Send,
  Trophy,
  X,
  XCircle,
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
import '../../games/quien-soy/QuienSoyGame.css';

export function OnlineQuienSoy({
  gameState,
  myPlayerId,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [guessText, setGuessText] = useState('');

  if (gameState.phase === 'finished') {
    const standings = [...gameState.players]
      .map((p) => {
        const total = gameState.history
          .filter((h) => h.playerId === p.id)
          .reduce((acc, h) => acc + (h.points || 0), 0);
        return { ...p, total };
      })
      .sort((a, b) => b.total - a.total);

    return (
      <div className="qs-scoreboard-wrap">
        <Card variant="felt" className="qs-podium-hero">
          <div className="qs-podium-hero__content">
            <div className="qs-podium-trophy" aria-hidden="true">
              <Trophy size={34} />
            </div>
            <Badge variant="gold">Partida online finalizada</Badge>
            <h2 className="qs-podium-title">¡Ganó {standings[0]?.name}!</h2>
            <p className="qs-podium-sub">
              Puntaje máximo:{' '}
              <strong className="mono-num">{standings[0]?.total ?? 0} puntos</strong>
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Posiciones y personajes</CardTitle>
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
                  {standings.map((p, idx) => (
                    <tr key={p.id} className={idx === 0 ? 'is-leader' : ''}>
                      <td>
                        <span className={`qs-rank-pill rank-${idx + 1}`}>
                          {idx === 0 && <Award size={14} aria-hidden="true" />}
                          <span>{idx + 1}°</span>
                        </span>
                      </td>
                      <td className="qs-standings-name">{p.name}</td>
                      <td className="is-num mono-num qs-standings-total">
                        {p.total} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="qs-history-list" style={{ marginTop: '1.25rem' }} role="list">
              {gameState.history.map((item, idx) => (
                <li key={idx} className="qs-history-item">
                  <div>
                    <strong>{item.playerName}: </strong>
                    <span>{item.cardName}</span>{' '}
                    <span className="qs-history-cat">({item.categoryLabel})</span>
                  </div>
                  <Badge variant={item.guessed ? 'success' : 'danger'}>
                    {item.guessed ? `+${item.points} pts` : '0 pts'}
                  </Badge>
                </li>
              ))}
            </ul>

            <div className="qs-scoreboard-actions">
              {isHost ? (
                <>
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => onAction('rematch')}
                  >
                    <RotateCcw size={18} />
                    <span>Jugar revancha</span>
                  </Button>
                  <Button variant="secondary" size="md" onClick={onReturnLobby}>
                    <Home size={17} />
                    <span>Volver al lobby</span>
                  </Button>
                </>
              ) : (
                <Badge variant="gold">
                  Esperando al anfitrión para revancha o volver al lobby...
                </Badge>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  const currentTurn = gameState.turns[gameState.turnIndex];
  const isMyTurn = currentTurn?.playerId === myPlayerId;
  const possiblePoints = Math.max(20, 100 - (currentTurn?.hintsUsed || 0) * 20);

  const handleGuessSubmit = (event) => {
    event.preventDefault();
    if (!guessText.trim()) return;
    onAction('guess', { guess: guessText.trim() });
    setGuessText('');
  };

  return (
    <div className="qs-solo-wrap">
      <Card>
        <CardHeader>
          <div className="qs-section-head">
            <div>
              <CardTitle>Tarjetas en la frente de la mesa</CardTitle>
              <CardSubtitle>
                Cada jugador ve las tarjetas de todos los demás, pero nunca la suya.
              </CardSubtitle>
            </div>
            <Badge variant="felt">
              Turno {gameState.turnIndex + 1}/{gameState.turns.length}
            </Badge>
          </div>
        </CardHeader>
        <CardBody>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '0.75rem',
            }}
          >
            {gameState.turns.map((turn, idx) => {
              const isCurrent = idx === gameState.turnIndex;
              return (
                <div
                  key={turn.key}
                  style={{
                    padding: '0.85rem',
                    borderRadius: '12px',
                    border: '2px solid var(--border-ink)',
                    backgroundColor: isCurrent
                      ? 'var(--accent-gold-soft)'
                      : 'var(--bg-canvas)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <strong>{turn.playerName}</strong>
                    {isCurrent && <Badge variant="felt">Turno</Badge>}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                    {turn.categoryLabel}
                  </div>
                  <div
                    style={{
                      marginTop: '0.4rem',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: '1.1rem',
                    }}
                  >
                    {turn.isSecretHidden ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        <EyeOff size={15} aria-hidden="true" />
                        <span>Tu tarjeta secreta</span>
                      </span>
                    ) : (
                      <span>{turn.cardName}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {currentTurn && (
        <Card variant={isMyTurn ? 'default' : 'felt'}>
          <CardBody>
            <div className="qs-section-head" style={{ marginBottom: '1rem' }}>
              <div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                  <Badge variant="gold">Categoría: {currentTurn.categoryLabel}</Badge>
                  <Badge variant="success">En juego: {possiblePoints} pts</Badge>
                </div>
                <h2
                  style={{
                    color: isMyTurn ? 'var(--ink-primary)' : 'var(--ink-on-dark)',
                  }}
                >
                  {isMyTurn
                    ? '¡Es tu turno de adivinar!'
                    : `Turno de ${currentTurn.playerName} (${currentTurn.cardName})`}
                </h2>
                <p
                  style={{
                    marginTop: '0.25rem',
                    color: isMyTurn
                      ? 'var(--ink-secondary)'
                      : 'var(--ink-on-dark-muted)',
                  }}
                >
                  {isMyTurn
                    ? 'Preguntale al grupo por voz o chat con Sí/No, pedí pistas o escribí tu respuesta.'
                    : 'Respondele a sus preguntas con Sí o No sin decirle el nombre.'}
                </p>
              </div>
            </div>

            {currentTurn.unlockedHints?.length > 0 && (
              <ul className="qs-hints-list" style={{ marginBottom: '1rem' }}>
                {currentTurn.unlockedHints.map((hint, idx) => (
                  <li key={idx}>
                    <strong>Pista {idx + 1}:</strong> {hint}
                  </li>
                ))}
              </ul>
            )}

            {currentTurn.feedback && (
              <div
                className="online-panel__error"
                style={{
                  marginBottom: '1rem',
                  backgroundColor: currentTurn.guessed
                    ? 'var(--state-success-soft)'
                    : 'var(--state-danger-soft)',
                  borderColor: currentTurn.guessed
                    ? 'var(--state-success)'
                    : 'var(--state-danger)',
                  color: currentTurn.guessed
                    ? 'var(--state-success)'
                    : 'var(--state-danger)',
                }}
              >
                {currentTurn.feedback}
              </div>
            )}

            {!currentTurn.revealed && isMyTurn && (
              <div className="qs-guess-form">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentTurn.hintsUsed >= currentTurn.maxHints}
                    onClick={() => onAction('request_hint')}
                  >
                    <Lightbulb size={15} />
                    <HelpCircle size={15} />
                    <span>
                      Pedir pista ({currentTurn.hintsUsed}/{currentTurn.maxHints})
                    </span>
                  </Button>
                  <Button
                    variant="felt"
                    size="sm"
                    onClick={() => onAction('mark_guessed')}
                  >
                    <CheckCircle2 size={15} />
                    <span>Lo dije en voz alta (+{possiblePoints} pts)</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onAction('give_up')}
                  >
                    <XCircle size={15} />
                    <span>Me rindo</span>
                  </Button>
                </div>

                <form
                  onSubmit={handleGuessSubmit}
                  style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}
                >
                  <label htmlFor="online-qs-guess" className="sr-only">
                    Escribí tu respuesta
                  </label>
                  <input
                    id="online-qs-guess"
                    type="text"
                    className="qs-input qs-input--lg"
                    style={{ flex: 1, minWidth: '200px' }}
                    value={guessText}
                    placeholder={`Arriesgar nombre (${currentTurn.attemptsLeft} intentos)...`}
                    onChange={(e) => setGuessText(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!guessText.trim()}
                  >
                    <Send size={17} />
                    <span>Adivinar</span>
                  </Button>
                </form>
              </div>
            )}

            {currentTurn.revealed && (isMyTurn || isHost) && (
              <Button
                variant="primary"
                size="lg"
                onClick={() => onAction('next_turn')}
              >
                <span>
                  {gameState.turnIndex + 1 < gameState.turns.length
                    ? 'Siguiente turno'
                    : 'Ver podio final'}
                </span>
                <ArrowRight size={19} />
              </Button>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
