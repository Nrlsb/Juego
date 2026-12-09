import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Home,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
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
import '../../games/impostor/ImpostorGame.css';

export function OnlineImpostor({
  gameState,
  myPlayerId,
  isHost,
  onAction,
  onReturnLobby,
}) {
  const [clueText, setClueText] = useState('');
  const [guessText, setGuessText] = useState('');

  useEffect(() => {
    setClueText('');
    setGuessText('');
  }, [gameState.phase]);

  const isImpostor = gameState.myRole === 'impostor';
  const activePlayers = (gameState.players || []).filter(
    (p) => !(gameState.eliminatedIds || []).includes(p.id)
  );
  const amAlive = activePlayers.some((p) => p.id === myPlayerId);
  const myClue = gameState.cluesByPlayer?.[myPlayerId] || '';

  const handleSubmitClue = (e) => {
    e.preventDefault();
    if (!clueText.trim()) return;
    onAction('submit_clue', { clue: clueText.trim() });
    setClueText('');
  };

  const handleSubmitImpostorGuess = (e) => {
    e.preventDefault();
    if (!guessText.trim()) return;
    onAction('impostor_guess', { guess: guessText.trim() });
  };

  return (
    <div className="imp-wrap">
      <Card
        variant={isImpostor ? 'default' : 'felt'}
        className={`imp-debate-banner ${isImpostor ? 'is-impostor' : ''}`}
      >
        <div className="imp-debate-row">
          <div>
            <Badge variant={isImpostor ? 'danger' : 'gold'}>
              {isImpostor ? (
                <>
                  <AlertTriangle size={13} aria-hidden="true" />
                  <span>Tu rol: ¡SOS EL IMPOSTOR!</span>
                </>
              ) : (
                <>
                  <ShieldAlert size={13} aria-hidden="true" />
                  <span>Tu rol: Inocente</span>
                </>
              )}
            </Badge>

            {gameState.secretWord ? (
              <h2
                className="imp-debate-title"
                style={{ color: isImpostor ? 'var(--ink-primary)' : 'var(--ink-on-dark)' }}
              >
                Palabra secreta: <span style={{ color: 'var(--accent-gold)' }}>{gameState.secretWord}</span>
              </h2>
            ) : (
              <h2 className="imp-debate-title" style={{ color: 'var(--state-danger)' }}>
                No conocés la palabra secreta. ¡Improvisá y disimulá!
              </h2>
            )}

            <p
              className="imp-hero__sub"
              style={{ color: isImpostor ? 'var(--ink-secondary)' : 'var(--ink-on-dark-muted)' }}
            >
              {gameState.categoryLabel
                ? `Categoría de la ronda: ${gameState.categoryLabel}`
                : 'Categoría oculta (modo difícil).'}
            </p>
          </div>

          <Badge variant="gold">
            {gameState.impostorsCount}{' '}
            {gameState.impostorsCount === 1 ? 'impostor' : 'impostores'}
          </Badge>
        </div>
      </Card>

      {gameState.summary && gameState.phase !== 'finished' && (
        <div className="imp-notice">{gameState.summary}</div>
      )}

      {gameState.phase === 'clues' && (
        <div className="imp-setup-grid">
          <Card>
            <CardHeader>
              <CardTitle>Tu pista</CardTitle>
              <CardSubtitle>
                Escribí 1 pista breve relacionada (sin decir la palabra).
              </CardSubtitle>
            </CardHeader>
            <CardBody>
              {!amAlive ? (
                <Badge variant="default">Fuiste eliminado en esta ronda.</Badge>
              ) : myClue ? (
                <div className="imp-notice">
                  Enviaste tu pista: <strong>"{myClue}"</strong>. Esperando al resto...
                </div>
              ) : (
                <form className="imp-guess-form" onSubmit={handleSubmitClue}>
                  <input
                    type="text"
                    maxLength={40}
                    className="imp-input"
                    value={clueText}
                    placeholder="Ej: se usa cuando llueve..."
                    onChange={(e) => setClueText(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={!clueText.trim()}
                  >
                    <Send size={17} />
                    <span>Enviar pista</span>
                  </Button>
                </form>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="imp-head-row">
                <div>
                  <CardTitle>Pistas en la mesa</CardTitle>
                  <CardSubtitle>
                    {Object.keys(gameState.cluesByPlayer || {}).length} de{' '}
                    {activePlayers.length} enviadas.
                  </CardSubtitle>
                </div>
                {isHost && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onAction('start_voting')}
                  >
                    Pasar a votación
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardBody>
              <div className="imp-players-list">
                {activePlayers.map((p) => {
                  const clue = gameState.cluesByPlayer?.[p.id];
                  return (
                    <div key={p.id} className="imp-player-chip" style={{ justifyContent: 'space-between' }}>
                      <span>
                        <MessageSquare size={15} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                        {p.name}
                      </span>
                      <Badge variant={clue ? 'success' : 'default'}>
                        {clue ? clue : 'Escribiendo...'}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {gameState.phase === 'voting' && (
        <Card>
          <CardHeader>
            <div className="imp-head-row">
              <div>
                <CardTitle>Votación secreta</CardTitle>
                <CardSubtitle>
                  Votaron {gameState.votedPlayerIds?.length || 0} de{' '}
                  {activePlayers.length} jugadores.
                </CardSubtitle>
              </div>
              {isHost && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onAction('finish_voting')}
                >
                  Cerrar votación
                </Button>
              )}
            </div>
          </CardHeader>
          <CardBody>
            <div className="imp-vote-grid">
              {activePlayers.map((p) => {
                const clue = gameState.cluesByPlayer?.[p.id];
                const isMe = p.id === myPlayerId;
                const votedThis = gameState.myVote === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!amAlive || isMe || Boolean(gameState.myVote)}
                    className="imp-vote-card"
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      borderColor: votedThis ? 'var(--accent-primary)' : undefined,
                      background: votedThis ? 'var(--accent-gold-soft)' : undefined,
                    }}
                    onClick={() => onAction('cast_vote', { targetId: p.id })}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                      <span className="imp-vote-name">
                        {p.name}
                        {isMe ? ' (Vos)' : ''}
                      </span>
                      <Badge variant={votedThis ? 'gold' : 'danger'}>
                        {votedThis ? 'Tu voto' : isMe ? 'Sos vos' : 'Votar'}
                      </Badge>
                    </div>
                    {clue && (
                      <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                        Pista: “{clue}”
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {gameState.phase === 'impostor_guess' && (
        <Card className="imp-privacy-card imp-center">
          <Badge variant="warn">Última chance del Impostor</Badge>
          <h2 className="imp-privacy-title">
            {isImpostor
              ? '¡Te atraparon! Adiviná la palabra para ganar'
              : 'El impostor está intentando adivinar la palabra...'}
          </h2>
          <p className="imp-privacy-sub">{gameState.summary}</p>
          {isImpostor && (
            <form className="imp-guess-form" onSubmit={handleSubmitImpostorGuess}>
              <input
                type="text"
                className="imp-input"
                value={guessText}
                placeholder="Escribí la palabra secreta..."
                onChange={(e) => setGuessText(e.target.value)}
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={!guessText.trim()}
              >
                <Check size={17} />
                <span>Arriesgar palabra</span>
              </Button>
            </form>
          )}
        </Card>
      )}

      {gameState.phase === 'finished' && (
        <Card variant="felt" className="imp-privacy-card imp-center">
          <Badge variant="gold">
            <Sparkles size={14} aria-hidden="true" />
            <span>
              {gameState.winner === 'civilians'
                ? 'Ganaron los inocentes'
                : 'Ganó el Impostor'}
            </span>
          </Badge>
          <h2 className="imp-role-word">{gameState.secretWord}</h2>
          <p className="imp-privacy-sub" style={{ color: 'var(--ink-on-dark)' }}>
            {gameState.summary}
          </p>
          <p style={{ margin: 0, color: 'var(--ink-on-dark-muted)' }}>
            <Users size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Impostor(es):{' '}
            <strong>
              {(gameState.players || [])
                .filter((p) => (gameState.impostorIds || []).includes(p.id))
                .map((p) => p.name)
                .join(', ')}
            </strong>
          </p>

          <div className="imp-end-actions">
            {isHost ? (
              <>
                <Button variant="primary" size="lg" onClick={() => onAction('rematch')}>
                  <RotateCcw size={18} />
                  <span>Jugar otra ronda</span>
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
        </Card>
      )}
    </div>
  );
}
