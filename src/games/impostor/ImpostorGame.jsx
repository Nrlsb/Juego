import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Eye,
  EyeOff,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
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
import {
  IMPOSTOR_CATEGORIES,
  normalizeImpostorWord,
  pickImpostorWord,
} from './data/words';
import { playTick, playWin } from '../../lib/sound';
import './ImpostorGame.css';

const DEFAULT_NAMES = ['Sofía', 'Martín', 'Lucía', 'Mateo'];

export function ImpostorGame() {
  const [phase, setPhase] = useState('setup'); // setup | pass | role | debate | vote | impostor_guess | finished
  const [playerNames, setPlayerNames] = useState(DEFAULT_NAMES);
  const [selectedCategories, setSelectedCategories] = useState(
    IMPOSTOR_CATEGORIES.map((c) => c.id)
  );
  const [impostorCount, setImpostorCount] = useState(1);
  const [showCategoryToImpostor, setShowCategoryToImpostor] = useState(true);
  const [debateMinutes, setDebateMinutes] = useState(3);

  const [roundData, setRoundData] = useState(null);
  const [revealIndex, setRevealIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);
  const [guessText, setGuessText] = useState('');
  const [winner, setWinner] = useState(''); // 'civilians' | 'impostors'
  const [outcomeMsg, setOutcomeMsg] = useState('');

  useEffect(() => {
    if (phase !== 'debate' || !timerRunning) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, timerRunning]);

  const handleToggleCategory = (catId) => {
    setSelectedCategories((prev) => {
      if (prev.includes(catId)) {
        return prev.length > 1 ? prev.filter((id) => id !== catId) : prev;
      }
      return [...prev, catId];
    });
  };

  const handleAddPlayer = () => {
    if (playerNames.length >= 10) return;
    setPlayerNames((prev) => [...prev, `Jugador ${prev.length + 1}`]);
  };

  const handleRemovePlayer = (idx) => {
    if (playerNames.length <= 3) return;
    setPlayerNames((prev) => prev.filter((_, i) => i !== idx));
  };

  const startNewRound = () => {
    const cleanPlayers = playerNames.map((n, i) => ({
      id: `loc_${i}`,
      name: n.trim() || `Jugador ${i + 1}`,
    }));
    const actualImpostors =
      cleanPlayers.length >= 6 && impostorCount === 2 ? 2 : 1;

    const indices = cleanPlayers.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const impostorIds = indices
      .slice(0, actualImpostors)
      .map((i) => cleanPlayers[i].id);

    const secret = pickImpostorWord(selectedCategories);

    setRoundData({
      players: cleanPlayers,
      impostorIds,
      eliminatedIds: [],
      ...secret,
    });
    setRevealIndex(0);
    setSecondsLeft(debateMinutes * 60);
    setTimerRunning(false);
    setGuessText('');
    setWinner('');
    setOutcomeMsg('');
    setPhase('pass');
  };

  const handleRevealNext = () => {
    playTick();
    if (revealIndex + 1 < roundData.players.length) {
      setRevealIndex((i) => i + 1);
      setPhase('pass');
    } else {
      setPhase('debate');
      setTimerRunning(true);
    }
  };

  const handleAccusePlayer = (targetId) => {
    if (!roundData) return;
    const accused = roundData.players.find((p) => p.id === targetId);
    if (!accused) return;

    const isImp = roundData.impostorIds.includes(targetId);
    if (!isImp) {
      setWinner('impostors');
      setOutcomeMsg(
        `Expulsaron a ${accused.name}, que era inocente. ¡El Impostor gana la ronda!`
      );
      setPhase('finished');
      playWin();
      return;
    }

    const nextEliminated = [...roundData.eliminatedIds, targetId];
    const remainingImpostors = roundData.impostorIds.filter(
      (id) => !nextEliminated.includes(id)
    );

    setRoundData({ ...roundData, eliminatedIds: nextEliminated });

    if (remainingImpostors.length > 0) {
      setOutcomeMsg(
        `¡Atraparon a ${accused.name}, era impostor! Pero todavía queda ${remainingImpostors.length} infiltrado en la mesa.`
      );
      setPhase('debate');
      return;
    }

    setOutcomeMsg(
      `¡Descubrieron al impostor (${accused.name})! Tiene 1 último intento para adivinar la palabra secreta.`
    );
    setPhase('impostor_guess');
  };

  const handleImpostorGuess = (event) => {
    event.preventDefault();
    if (!guessText.trim() || !roundData) return;
    const hit =
      normalizeImpostorWord(guessText) === normalizeImpostorWord(roundData.word);
    if (hit) {
      setWinner('impostors');
      setOutcomeMsg(
        `¡Increíble! El impostor adivinó "${roundData.word}" y robó la victoria.`
      );
    } else {
      setWinner('civilians');
      setOutcomeMsg(
        `Falló con "${guessText.trim()}". La palabra era "${roundData.word}". ¡Gana el grupo!`
      );
    }
    setPhase('finished');
    playWin();
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  if (phase === 'setup') {
    const canTwoImpostors = playerNames.length >= 6;
    return (
      <div className="imp-wrap">
        <Card variant="felt" className="imp-hero">
          <div className="imp-hero__inner">
            <Badge variant="gold">
              <ShieldAlert size={13} aria-hidden="true" />
              <span>Party Game · Pasa y Juega</span>
            </Badge>
            <h1 className="imp-hero__title">El Impostor</h1>
            <p className="imp-hero__sub">
              Todos reciben la misma palabra secreta menos uno. Den una pista por
              turno, descubran quién está improvisando y voten antes de que se escape.
            </p>
          </div>
        </Card>

        <div className="imp-setup-grid">
          <Card>
            <CardHeader>
              <div className="imp-head-row">
                <div>
                  <CardTitle>Jugadores ({playerNames.length}/10)</CardTitle>
                  <CardSubtitle>Mínimo 3 jugadores en la ronda.</CardSubtitle>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={playerNames.length >= 10}
                  onClick={handleAddPlayer}
                >
                  <Plus size={16} />
                  <span>Agregar</span>
                </Button>
              </div>
            </CardHeader>
            <CardBody>
              <div className="imp-players-list">
                {playerNames.map((name, idx) => (
                  <div key={idx} className="imp-player-row">
                    <input
                      type="text"
                      maxLength={20}
                      className="imp-input"
                      value={name}
                      onChange={(e) => {
                        const next = [...playerNames];
                        next[idx] = e.target.value;
                        setPlayerNames(next);
                      }}
                    />
                    <button
                      type="button"
                      className="imp-remove-btn"
                      disabled={playerNames.length <= 3}
                      onClick={() => handleRemovePlayer(idx)}
                      aria-label="Quitar jugador"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reglas de la partida</CardTitle>
              <CardSubtitle>Elegí categorías, impostores y tiempo de debate.</CardSubtitle>
            </CardHeader>
            <CardBody>
              <div className="imp-options-stack">
                <div>
                  <span className="imp-opt-label">Cantidad de impostores</span>
                  <div className="imp-pills">
                    {[1, 2].map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={count === 2 && !canTwoImpostors}
                        className={`imp-pill ${
                          (canTwoImpostors ? impostorCount : 1) === count
                            ? 'is-active'
                            : ''
                        }`}
                        onClick={() => setImpostorCount(count)}
                      >
                        {count} {count === 1 ? 'Impostor' : 'Impostores (6+ jug.)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="imp-opt-label">Pista para el impostor</span>
                  <div className="imp-pills">
                    <button
                      type="button"
                      className={`imp-pill ${showCategoryToImpostor ? 'is-active' : ''}`}
                      onClick={() => setShowCategoryToImpostor(true)}
                    >
                      Mostrar categoría
                    </button>
                    <button
                      type="button"
                      className={`imp-pill ${!showCategoryToImpostor ? 'is-active' : ''}`}
                      onClick={() => setShowCategoryToImpostor(false)}
                    >
                      Sin pistas (difícil)
                    </button>
                  </div>
                </div>

                <div>
                  <span className="imp-opt-label">Tiempo de debate</span>
                  <div className="imp-pills">
                    {[2, 3, 5].map((min) => (
                      <button
                        key={min}
                        type="button"
                        className={`imp-pill ${debateMinutes === min ? 'is-active' : ''}`}
                        onClick={() => setDebateMinutes(min)}
                      >
                        {min} min
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="imp-opt-label">Categorías de palabras</span>
                  <div className="imp-pills">
                    {IMPOSTOR_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        className={`imp-pill ${
                          selectedCategories.includes(cat.id) ? 'is-active' : ''
                        }`}
                        onClick={() => handleToggleCategory(cat.id)}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button variant="primary" size="lg" fullWidth onClick={startNewRound}>
                  <Play size={19} />
                  <span>Repartir roles secretos</span>
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  if (phase === 'pass' && roundData) {
    const currentPlayer = roundData.players[revealIndex];
    return (
      <div className="imp-wrap imp-center">
        <Card className="imp-privacy-card">
          <Badge variant="gold">
            Turno {revealIndex + 1} de {roundData.players.length}
          </Badge>
          <h2 className="imp-privacy-title">Pasale el dispositivo a {currentPlayer.name}</h2>
          <p className="imp-privacy-sub">
            Asegurate de que nadie más esté mirando la pantalla antes de revelar tu rol.
          </p>
          <Button variant="primary" size="lg" onClick={() => setPhase('role')}>
            <Eye size={19} />
            <span>Ver mi rol secreto</span>
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'role' && roundData) {
    const currentPlayer = roundData.players[revealIndex];
    const isImpostor = roundData.impostorIds.includes(currentPlayer.id);
    return (
      <div className="imp-wrap imp-center">
        <Card
          variant={isImpostor ? 'default' : 'felt'}
          className={`imp-role-card ${isImpostor ? 'is-impostor' : ''}`}
        >
          <Badge variant={isImpostor ? 'danger' : 'gold'}>
            {currentPlayer.name}
          </Badge>

          {isImpostor ? (
            <>
              <div className="imp-role-icon" aria-hidden="true">
                <AlertTriangle size={40} />
              </div>
              <h2 className="imp-role-word">¡SOS EL IMPOSTOR!</h2>
              <p className="imp-role-desc">
                {showCategoryToImpostor
                  ? `La categoría es "${roundData.categoryLabel}". Escuchá con atención y disimulá.`
                  : 'No sabés la palabra ni la categoría. Escuchá las pistas y mezclate.'}
              </p>
            </>
          ) : (
            <>
              <span className="imp-role-cat">Categoría: {roundData.categoryLabel}</span>
              <h2 className="imp-role-word">{roundData.word}</h2>
              <p className="imp-role-desc">
                Memorizá esta palabra. Da una pista sutil sin regalarle la respuesta al impostor.
              </p>
            </>
          )}

          <Button variant="primary" size="lg" onClick={handleRevealNext}>
            <EyeOff size={18} />
            <span>
              {revealIndex + 1 < roundData.players.length
                ? 'Ocultar y pasar al siguiente'
                : 'Ocultar y empezar debate'}
            </span>
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'debate' && roundData) {
    const alivePlayers = roundData.players.filter(
      (p) => !roundData.eliminatedIds.includes(p.id)
    );
    return (
      <div className="imp-wrap">
        <Card variant="felt" className="imp-debate-banner">
          <div className="imp-debate-row">
            <div>
              <Badge variant="gold">Ronda de pistas y debate</Badge>
              <h2 className="imp-debate-title">¿Quién está mintiendo en la mesa?</h2>
              <p className="imp-hero__sub">
                Cada jugador dice una palabra relacionada en voz alta. Cuando estén
                listos, pasen a la votación.
              </p>
            </div>
            <div className="imp-timer-box">
              <Clock size={20} aria-hidden="true" />
              <span className="mono-num imp-timer-val">{formatTimer(secondsLeft)}</span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setTimerRunning((r) => !r)}
              >
                {timerRunning ? 'Pausar' : 'Reanudar'}
              </Button>
            </div>
          </div>
        </Card>

        {outcomeMsg && (
          <div className="imp-notice">{outcomeMsg}</div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>En juego ({alivePlayers.length})</CardTitle>
            <CardSubtitle>
              Categoría de la ronda: <strong>{roundData.categoryLabel}</strong>
            </CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="imp-chips-grid">
              {alivePlayers.map((p) => (
                <div key={p.id} className="imp-player-chip">
                  <Users size={16} aria-hidden="true" />
                  <span>{p.name}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => {
                  setTimerRunning(false);
                  setPhase('vote');
                }}
              >
                <span>Ir a la votación grupal</span>
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (phase === 'vote' && roundData) {
    const alivePlayers = roundData.players.filter(
      (p) => !roundData.eliminatedIds.includes(p.id)
    );
    return (
      <div className="imp-wrap">
        <Card>
          <CardHeader>
            <CardTitle>¿A quién acusa la mayoría?</CardTitle>
            <CardSubtitle>
              Tocá al jugador elegido por votación para revelar si era inocente o impostor.
            </CardSubtitle>
          </CardHeader>
          <CardBody>
            <div className="imp-vote-grid">
              {alivePlayers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="imp-vote-card"
                  onClick={() => handleAccusePlayer(p.id)}
                >
                  <span className="imp-vote-name">{p.name}</span>
                  <Badge variant="danger">Acusar</Badge>
                </button>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (phase === 'impostor_guess' && roundData) {
    return (
      <div className="imp-wrap imp-center">
        <Card className="imp-privacy-card">
          <Badge variant="warn">Última oportunidad del Impostor</Badge>
          <h2 className="imp-privacy-title">¡Adiviná la palabra secreta!</h2>
          <p className="imp-privacy-sub">{outcomeMsg}</p>
          <form className="imp-guess-form" onSubmit={handleImpostorGuess}>
            <input
              type="text"
              className="imp-input"
              value={guessText}
              placeholder="Escribí la palabra secreta..."
              onChange={(e) => setGuessText(e.target.value)}
            />
            <Button type="submit" variant="primary" size="lg" disabled={!guessText.trim()}>
              <Check size={18} />
              <span>Intentar robo</span>
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  if (phase === 'finished' && roundData) {
    const impostorNames = roundData.players
      .filter((p) => roundData.impostorIds.includes(p.id))
      .map((p) => p.name)
      .join(', ');

    return (
      <div className="imp-wrap imp-center">
        <Card variant="felt" className="imp-privacy-card">
          <Badge variant="gold">
            <Sparkles size={14} aria-hidden="true" />
            <span>{winner === 'civilians' ? 'Victoria del grupo' : 'Victoria del Impostor'}</span>
          </Badge>
          <h2 className="imp-role-word">{roundData.word}</h2>
          <p className="imp-privacy-sub" style={{ color: 'var(--ink-on-dark)' }}>
            {outcomeMsg}
          </p>
          <p style={{ margin: 0, color: 'var(--ink-on-dark-muted)' }}>
            Impostor(es): <strong>{impostorNames}</strong> · Categoría: {roundData.categoryLabel}
          </p>

          <div className="imp-end-actions">
            <Button variant="primary" size="lg" onClick={startNewRound}>
              <RotateCcw size={18} />
              <span>Otra ronda rápida</span>
            </Button>
            <Button variant="secondary" size="md" onClick={() => setPhase('setup')}>
              <span>Cambiar jugadores</span>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return null;
}
