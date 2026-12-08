import { useEffect, useRef, useState } from 'react';
import { Dices, Play, RotateCw } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { playReveal, playTick } from '../../../lib/sound';

export function LetterRoulette({
  roundNumber,
  totalRounds,
  letterPool,
  initialLetter,
  onStartRound,
}) {
  const [displayLetter, setDisplayLetter] = useState(initialLetter || letterPool[0]);
  const [selectedLetter, setSelectedLetter] = useState(initialLetter || letterPool[0]);
  const [isSpinning, setIsSpinning] = useState(true);
  const timerRef = useRef(null);

  const runSpin = (targetPool) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    const pool = targetPool.length > 0 ? targetPool : ['A', 'B', 'C', 'M', 'S'];
    const finalLetter = pool[Math.floor(Math.random() * pool.length)];
    setSelectedLetter(finalLetter);
    setIsSpinning(true);

    let step = 0;
    const totalSteps = 18;

    const tick = () => {
      step += 1;
      if (step < totalSteps) {
        const randomChar = pool[Math.floor(Math.random() * pool.length)];
        setDisplayLetter(randomChar);
        playTick();
        const delay = 45 + step * 11;
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setDisplayLetter(finalLetter);
        setIsSpinning(false);
        playReveal();
      }
    };

    timerRef.current = window.setTimeout(tick, 45);
  };

  useEffect(() => {
    runSpin(letterPool);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundNumber]);

  return (
    <div className="tf-center-stage">
      <Card className="tf-roulette-card">
        <div className="tf-roulette-meta">
          <Badge variant="felt">
            Ronda {roundNumber} de {totalRounds}
          </Badge>
          <Badge variant="gold">
            <Dices size={14} />
            <span>Sorteo de letra</span>
          </Badge>
        </div>

        <h2 className="tf-roulette-heading">
          {isSpinning ? 'Girando la ficha...' : '¡Letra confirmada!'}
        </h2>
        <p className="tf-roulette-sub">
          Todas las palabras válidas de esta ronda deben empezar con esta letra.
        </p>

        <div
          className={`tf-letter-tile ${isSpinning ? 'is-spinning' : 'is-settled'}`}
          aria-live="polite"
        >
          <span>{displayLetter}</span>
        </div>

        <div className="tf-roulette-actions">
          <Button
            variant="secondary"
            size="md"
            disabled={isSpinning}
            onClick={() => runSpin(letterPool)}
          >
            <RotateCw size={17} />
            <span>Volver a sortear</span>
          </Button>
          <Button
            variant="primary"
            size="lg"
            disabled={isSpinning}
            onClick={() => onStartRound(selectedLetter)}
          >
            <Play size={19} />
            <span>¡Empezar con la {selectedLetter}!</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
