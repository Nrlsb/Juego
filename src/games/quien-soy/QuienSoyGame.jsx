import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { CHARACTER_CATEGORIES, CHARACTERS } from './data/characters';
import { shuffleCards } from './engine/matching';
import { SetupScreen } from './components/SetupScreen';
import { ManualAssignScreen } from './components/ManualAssignScreen';
import { ClassicTurnScreen } from './components/ClassicTurnScreen';
import { BlitzTurnScreen } from './components/BlitzTurnScreen';
import { SoloTurnScreen } from './components/SoloTurnScreen';
import { ScoreboardScreen } from './components/ScoreboardScreen';
import './QuienSoyGame.css';

const INITIAL_PLAYERS = [
  { id: 'qs_1', name: 'Jugador 1' },
  { id: 'qs_2', name: 'Jugador 2' },
];

const INITIAL_CONFIG = {
  mode: 'classic',
  roundsPerPlayer: 1,
  classicSeconds: 0,
  blitzSeconds: 60,
  soloCount: 5,
  soloAnswerMode: 'text',
  soloHideCategory: false,
  manualAssign: false,
  categoryIds: CHARACTER_CATEGORIES.map((c) => c.id),
};

export function QuienSoyGame({ onBackToHub }) {
  const [phase, setPhase] = useState('setup');
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [config, setConfig] = useState(INITIAL_CONFIG);

  const [turnList, setTurnList] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [deck, setDeck] = useState([]);
  const [deckCursor, setDeckCursor] = useState(0);
  const [manualCards, setManualCards] = useState({});
  const [history, setHistory] = useState([]);
  const [soloStreak, setSoloStreak] = useState(0);

  const sanitizedPlayers = useMemo(
    () =>
      players.map((p, idx) => ({
        ...p,
        name: p.name.trim() || `Jugador ${idx + 1}`,
      })),
    [players]
  );

  const buildFilteredDeck = () => {
    const filtered = CHARACTERS.filter((c) => config.categoryIds.includes(c.category));
    return shuffleCards(filtered.length > 0 ? filtered : CHARACTERS);
  };

  const buildTurns = () => {
    if (config.mode === 'solo') {
      return Array.from({ length: config.soloCount }, (_, idx) => ({
        key: `solo_${idx}`,
        player: { id: 'solo', name: 'Vos' },
        author: null,
        target: null,
      }));
    }

    const list = [];
    for (let round = 0; round < config.roundsPerPlayer; round += 1) {
      for (let i = 0; i < sanitizedPlayers.length; i += 1) {
        const target = sanitizedPlayers[i];
        const author = sanitizedPlayers[(i + 1) % sanitizedPlayers.length];
        list.push({
          key: `t_${round}_${target.id}`,
          player: target,
          author,
          target,
        });
      }
    }
    return list;
  };

  const startGame = () => {
    const nextDeck = buildFilteredDeck();
    const nextTurns = buildTurns();

    setDeck(nextDeck);
    setTurnList(nextTurns);
    setTurnIndex(0);
    setDeckCursor(0);
    setManualCards({});
    setHistory([]);
    setSoloStreak(0);

    if (config.mode === 'classic' && config.manualAssign) {
      setPhase('manual_assign');
    } else {
      setPhase('playing');
    }
  };

  const handleManualComplete = (assignedMap) => {
    setManualCards(assignedMap);
    setPhase('playing');
  };

  const handleTurnDone = (record, consumedCards = 1) => {
    setHistory((prev) => [...prev, record]);
    if (config.mode === 'solo') {
      setSoloStreak((prev) => (record.guessed ? prev + 1 : 0));
    }
    const nextTurnIdx = turnIndex + 1;

    if (nextTurnIdx < turnList.length) {
      setTurnIndex(nextTurnIdx);
      setDeckCursor((prev) => prev + consumedCards);
    } else {
      setPhase('finished');
    }
  };

  const currentTurn = turnList[turnIndex];

  // Si en una partida muy larga se acaba el mazo, reciclamos automáticamente
  const getSafeDeckSlice = (start, count) => {
    if (deck.length === 0) return [];
    const slice = [];
    for (let i = 0; i < count; i += 1) {
      slice.push(deck[(start + i) % deck.length]);
    }
    return slice;
  };

  const currentClassicCard =
    config.mode === 'classic' && config.manualAssign && currentTurn
      ? manualCards[currentTurn.key]
      : getSafeDeckSlice(deckCursor, 1)[0];

  const currentSoloCard = getSafeDeckSlice(deckCursor, 1)[0];
  const currentBlitzCards = getSafeDeckSlice(deckCursor, 18);

  return (
    <div className="qs-game">
      {phase === 'setup' && (
        <div className="qs-game-intro">
          <div>
            <h1 className="qs-game-intro__title">¿Quién Soy?</h1>
            <p className="qs-game-intro__sub">
              Adiviná personajes, animales y objetos con preguntas de Sí o No, ráfagas
              contrarreloj o en Modo Adivinador para 1 jugador.
            </p>
          </div>
          <Badge variant="gold">{CHARACTERS.length} personajes · 1 a 8 jugadores · 3 modos</Badge>
        </div>
      )}

      {phase === 'setup' && (
        <SetupScreen
          players={players}
          onPlayersChange={setPlayers}
          config={config}
          onConfigChange={setConfig}
          onStartGame={startGame}
        />
      )}

      {phase === 'manual_assign' && (
        <ManualAssignScreen pairs={turnList} onComplete={handleManualComplete} />
      )}

      {phase === 'playing' &&
        config.mode === 'classic' &&
        currentTurn &&
        currentClassicCard && (
          <ClassicTurnScreen
            key={currentTurn.key}
            player={currentTurn.player}
            turnNumber={turnIndex + 1}
            totalTurns={turnList.length}
            card={currentClassicCard}
            turnSeconds={config.classicSeconds}
            onTurnComplete={(record) => handleTurnDone(record, 1)}
          />
        )}

      {phase === 'playing' && config.mode === 'blitz' && currentTurn && (
        <BlitzTurnScreen
          key={currentTurn.key}
          player={currentTurn.player}
          turnNumber={turnIndex + 1}
          totalTurns={turnList.length}
          cards={currentBlitzCards}
          blitzSeconds={config.blitzSeconds}
          onTurnComplete={(record) =>
            handleTurnDone(record, Math.max(1, record.cardsPlayed?.length || 1))
          }
        />
      )}

      {phase === 'playing' && config.mode === 'solo' && currentSoloCard && (
        <SoloTurnScreen
          key={`solo-${turnIndex}`}
          card={currentSoloCard}
          cardIndex={turnIndex}
          totalCards={turnList.length}
          allCharacters={CHARACTERS}
          answerMode={config.soloAnswerMode}
          hideCategory={config.soloHideCategory}
          currentStreak={soloStreak}
          onCardComplete={(record) => handleTurnDone(record, 1)}
        />
      )}

      {phase === 'finished' && (
        <ScoreboardScreen
          mode={config.mode}
          players={sanitizedPlayers}
          history={history}
          onRematch={startGame}
          onBackToSetup={() => setPhase('setup')}
          onBackToHub={onBackToHub}
        />
      )}
    </div>
  );
}
