import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { PassDeviceScreen } from '../../components/PassDeviceScreen/PassDeviceScreen';
import {
  DEFAULT_CATEGORIES,
  HARD_LETTERS,
  STANDARD_LETTERS,
} from './data/categories';
import { generateBotAnswers } from './engine/botEngine';
import { computeRoundScores } from './engine/scoring';
import { SetupScreen } from './components/SetupScreen';
import { LetterRoulette } from './components/LetterRoulette';
import { PlayTurnScreen } from './components/PlayTurnScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { ScoreboardScreen } from './components/ScoreboardScreen';
import './TuttiFruttiGame.css';

const INITIAL_PLAYERS = [
  { id: 'p_1', name: 'Jugador 1', type: 'human', difficulty: 'normal' },
  { id: 'p_2', name: 'Bot Sofía', type: 'bot', difficulty: 'normal' },
];

const INITIAL_CONFIG = {
  rounds: 5,
  turnSeconds: 60,
  includeHardLetters: false,
  categoryIds: DEFAULT_CATEGORIES.filter((c) => c.defaultSelected).map((c) => c.id),
};

export function TuttiFruttiGame({ onBackToHub }) {
  const [phase, setPhase] = useState('setup');
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [config, setConfig] = useState(INITIAL_CONFIG);
  const [customCategories, setCustomCategories] = useState([]);

  const [roundNumber, setRoundNumber] = useState(1);
  const [usedLetters, setUsedLetters] = useState([]);
  const [currentLetter, setCurrentLetter] = useState('A');
  const [turnPlayerIdx, setTurnPlayerIdx] = useState(0);
  const [roundAnswers, setRoundAnswers] = useState({});
  const [manualOverrides, setManualOverrides] = useState({});
  const [roundHistory, setRoundHistory] = useState([]);

  const availableCategories = useMemo(
    () => [...DEFAULT_CATEGORIES, ...customCategories],
    [customCategories]
  );

  const activeCategories = useMemo(
    () =>
      config.categoryIds
        .map((id) => availableCategories.find((cat) => cat.id === id))
        .filter(Boolean),
    [config.categoryIds, availableCategories]
  );

  const sanitizedPlayers = useMemo(
    () =>
      players.map((p, idx) => ({
        ...p,
        name: p.name.trim() || (p.type === 'bot' ? `Bot ${idx + 1}` : `Jugador ${idx + 1}`),
      })),
    [players]
  );

  const humanPlayers = useMemo(
    () => sanitizedPlayers.filter((p) => p.type === 'human'),
    [sanitizedPlayers]
  );

  const letterPool = useMemo(() => {
    const base = config.includeHardLetters
      ? [...STANDARD_LETTERS, ...HARD_LETTERS]
      : [...STANDARD_LETTERS];
    const remaining = base.filter((letter) => !usedLetters.includes(letter));
    return remaining.length > 0 ? remaining : base;
  }, [config.includeHardLetters, usedLetters]);

  const roundScoring = useMemo(
    () =>
      computeRoundScores(
        sanitizedPlayers,
        activeCategories,
        currentLetter,
        roundAnswers,
        manualOverrides
      ),
    [sanitizedPlayers, activeCategories, currentLetter, roundAnswers, manualOverrides]
  );

  const handleAddCustomCategory = (label) => {
    const id = `custom_${Date.now()}`;
    const newCat = {
      id,
      label,
      placeholder: `Palabra para ${label}...`,
      defaultSelected: true,
    };
    setCustomCategories((prev) => [...prev, newCat]);
    if (config.categoryIds.length < 8) {
      setConfig((prev) => ({
        ...prev,
        categoryIds: [...prev.categoryIds, id],
      }));
    }
  };

  const resetMatchState = () => {
    setRoundNumber(1);
    setUsedLetters([]);
    setRoundAnswers({});
    setManualOverrides({});
    setRoundHistory([]);
    setTurnPlayerIdx(0);
    setPhase('roulette');
  };

  const handleStartRoundWithLetter = (letter) => {
    setCurrentLetter(letter);
    setUsedLetters((prev) => (prev.includes(letter) ? prev : [...prev, letter]));
    setManualOverrides({});

    const nextAnswers = {};
    const generatedBotList = [];

    for (const player of sanitizedPlayers) {
      if (player.type === 'bot') {
        const botAns = generateBotAnswers(
          activeCategories,
          letter,
          player.difficulty || 'normal',
          generatedBotList
        );
        nextAnswers[player.id] = botAns;
        generatedBotList.push(botAns);
      }
    }

    setRoundAnswers(nextAnswers);

    if (humanPlayers.length === 0) {
      setPhase('review');
      return;
    }

    setTurnPlayerIdx(0);
    // Si hay un solo humano contra bots, evitamos pantalla intermedia
    setPhase(humanPlayers.length === 1 ? 'playing' : 'pass_device');
  };

  const handleSubmitHumanTurn = (answersForPlayer) => {
    const currentHuman = humanPlayers[turnPlayerIdx];
    setRoundAnswers((prev) => ({
      ...prev,
      [currentHuman.id]: answersForPlayer,
    }));

    const nextIdx = turnPlayerIdx + 1;
    if (nextIdx < humanPlayers.length) {
      setTurnPlayerIdx(nextIdx);
      setPhase('pass_device');
    } else {
      setPhase('review');
    }
  };

  const handleToggleOverride = (cellKey, shouldApprove) => {
    setManualOverrides((prev) => ({
      ...prev,
      [cellKey]: shouldApprove,
    }));
  };

  const handleConfirmRound = () => {
    setRoundHistory((prev) => [
      ...prev,
      {
        roundNumber,
        letter: currentLetter,
        totalsByPlayer: roundScoring.totalsByPlayer,
      },
    ]);

    if (roundNumber >= config.rounds) {
      setPhase('finished');
    } else {
      setPhase('scoreboard');
    }
  };

  const handleNextRound = () => {
    setRoundNumber((prev) => prev + 1);
    setRoundAnswers({});
    setManualOverrides({});
    setTurnPlayerIdx(0);
    setPhase('roulette');
  };

  const currentHuman = humanPlayers[turnPlayerIdx];

  return (
    <div className="tf-game">
      {phase === 'setup' && (
        <div className="tf-game-intro">
          <div>
            <h1 className="tf-game-intro__title">Tutti Frutti (Basta)</h1>
            <p className="tf-game-intro__sub">
              Armá tu mesa, elegí categorías y competí por completar palabras únicas antes
              que el reloj llegue a cero.
            </p>
          </div>
          <Badge variant="gold">2 a 6 jugadores · Local + Bots</Badge>
        </div>
      )}

      {phase === 'setup' && (
        <SetupScreen
          players={players}
          onPlayersChange={setPlayers}
          config={config}
          onConfigChange={setConfig}
          availableCategories={availableCategories}
          onAddCustomCategory={handleAddCustomCategory}
          onStartGame={resetMatchState}
        />
      )}

      {phase === 'roulette' && (
        <LetterRoulette
          roundNumber={roundNumber}
          totalRounds={config.rounds}
          letterPool={letterPool}
          initialLetter={letterPool[0]}
          onStartRound={handleStartRoundWithLetter}
        />
      )}

      {phase === 'pass_device' && currentHuman && (
        <PassDeviceScreen
          playerName={currentHuman.name}
          roundLabel={`Ronda ${roundNumber} de ${config.rounds}`}
          contextBadge={`Letra: ${currentLetter}`}
          hint="Cuando tengas el dispositivo en mano, tocá el botón para empezar tu tiempo."
          onReady={() => setPhase('playing')}
        />
      )}

      {phase === 'playing' && currentHuman && (
        <PlayTurnScreen
          key={`${roundNumber}-${currentHuman.id}`}
          player={currentHuman}
          roundNumber={roundNumber}
          totalRounds={config.rounds}
          letter={currentLetter}
          categories={activeCategories}
          turnSeconds={config.turnSeconds}
          onSubmitTurn={handleSubmitHumanTurn}
        />
      )}

      {phase === 'review' && (
        <ReviewScreen
          roundNumber={roundNumber}
          totalRounds={config.rounds}
          letter={currentLetter}
          players={sanitizedPlayers}
          categories={activeCategories}
          roundScoring={roundScoring}
          manualOverrides={manualOverrides}
          onToggleOverride={handleToggleOverride}
          onConfirmRound={handleConfirmRound}
        />
      )}

      {(phase === 'scoreboard' || phase === 'finished') && (
        <ScoreboardScreen
          isFinal={phase === 'finished'}
          roundNumber={roundNumber}
          totalRounds={config.rounds}
          players={sanitizedPlayers}
          roundHistory={roundHistory}
          onNextRound={handleNextRound}
          onRematch={resetMatchState}
          onBackToSetup={() => setPhase('setup')}
          onBackToHub={onBackToHub}
        />
      )}
    </div>
  );
}
