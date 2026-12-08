import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { MOVIE_CATEGORIES, MOVIES } from './data/movies';
import { filterMoviesByConfig, shuffleMovies } from './engine/movieEngine';
import { SetupScreen } from './components/SetupScreen';
import { CluesTurnScreen } from './components/CluesTurnScreen';
import { BlitzTurnScreen } from './components/BlitzTurnScreen';
import { MimicaTurnScreen } from './components/MimicaTurnScreen';
import { ScoreboardScreen } from './components/ScoreboardScreen';
import './AdivinaPeliculaGame.css';

const INITIAL_PLAYERS = [{ id: 'ap_1', name: 'Jugador 1' }];

const INITIAL_CONFIG = {
  mode: 'clues',
  answerMode: 'text',
  mediaType: 'all',
  era: 'all',
  soloCount: 5,
  roundsPerPlayer: 1,
  blitzSeconds: 60,
  mimicaSeconds: 60,
  categoryIds: MOVIE_CATEGORIES.map((c) => c.id),
};

export function AdivinaPeliculaGame({ onBackToHub }) {
  const [phase, setPhase] = useState('setup');
  const [players, setPlayers] = useState(INITIAL_PLAYERS);
  const [config, setConfig] = useState(INITIAL_CONFIG);

  const [deck, setDeck] = useState([]);
  const [turnList, setTurnList] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [deckCursor, setDeckCursor] = useState(0);
  const [history, setHistory] = useState([]);

  const sanitizedPlayers = useMemo(
    () =>
      players.map((p, idx) => ({
        ...p,
        name: p.name.trim() || `Jugador ${idx + 1}`,
      })),
    [players]
  );

  const buildFilteredDeck = () => {
    const filtered = filterMoviesByConfig(MOVIES, config);
    return shuffleMovies(filtered);
  };

  const buildTurns = () => {
    if (sanitizedPlayers.length === 1) {
      const soloPlayer = sanitizedPlayers[0];
      const total = config.mode === 'clues' ? config.soloCount : 1;
      return Array.from({ length: total }, (_, idx) => ({
        key: `ap_solo_${idx}`,
        player: soloPlayer,
      }));
    }

    const list = [];
    for (let round = 0; round < config.roundsPerPlayer; round += 1) {
      for (let i = 0; i < sanitizedPlayers.length; i += 1) {
        const player = sanitizedPlayers[i];
        list.push({
          key: `ap_${round}_${player.id}`,
          player,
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
    setHistory([]);
    setPhase('playing');
  };

  const handleTurnDone = (record, consumedCards = 1) => {
    setHistory((prev) => [...prev, record]);
    const nextTurnIdx = turnIndex + 1;

    if (nextTurnIdx < turnList.length) {
      setTurnIndex(nextTurnIdx);
      setDeckCursor((prev) => prev + consumedCards);
    } else {
      setPhase('finished');
    }
  };

  const getSafeDeckSlice = (start, count) => {
    if (deck.length === 0) return [];
    const slice = [];
    for (let i = 0; i < count; i += 1) {
      slice.push(deck[(start + i) % deck.length]);
    }
    return slice;
  };

  const currentTurn = turnList[turnIndex];
  const currentCluesMovie = getSafeDeckSlice(deckCursor, 1)[0];
  const currentBurstMovies = getSafeDeckSlice(deckCursor, 24);
  const isMultiplayer = sanitizedPlayers.length > 1;

  return (
    <div className="ap-game">
      {phase === 'setup' && (
        <div className="ap-game-intro">
          <div>
            <h1 className="ap-game-intro__title">Adiviná la Película o Serie</h1>
            <p className="ap-game-intro__sub">
              Descifrá películas y series con emojis, sinopsis crípticas y pistas progresivas
              en Cine Pistas, Ráfaga contrarreloj o Mímica en grupo.
            </p>
          </div>
          <Badge variant="gold">1 a 8 jugadores · 3 modos</Badge>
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

      {phase === 'playing' &&
        config.mode === 'clues' &&
        currentTurn &&
        currentCluesMovie && (
          <CluesTurnScreen
            key={currentTurn.key}
            player={currentTurn.player}
            isMultiplayer={isMultiplayer}
            turnNumber={turnIndex + 1}
            totalTurns={turnList.length}
            movie={currentCluesMovie}
            answerMode={config.answerMode}
            onTurnComplete={(record) => handleTurnDone(record, 1)}
          />
        )}

      {phase === 'playing' && config.mode === 'blitz' && currentTurn && (
        <BlitzTurnScreen
          key={currentTurn.key}
          player={currentTurn.player}
          isMultiplayer={isMultiplayer}
          turnNumber={turnIndex + 1}
          totalTurns={turnList.length}
          movies={currentBurstMovies}
          blitzSeconds={config.blitzSeconds}
          onTurnComplete={(record) =>
            handleTurnDone(record, Math.max(1, record.playedMovies?.length || 1))
          }
        />
      )}

      {phase === 'playing' && config.mode === 'mimica' && currentTurn && (
        <MimicaTurnScreen
          key={currentTurn.key}
          player={currentTurn.player}
          turnNumber={turnIndex + 1}
          totalTurns={turnList.length}
          movies={currentBurstMovies}
          mimicaSeconds={config.mimicaSeconds}
          onTurnComplete={(record) =>
            handleTurnDone(record, Math.max(1, record.playedMovies?.length || 1))
          }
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
