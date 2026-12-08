import { useEffect, useRef, useState } from 'react';

const PIP_POSITIONS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, isRolling, isLanding, dieIndex }) {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];

  return (
    <div
      className={[
        'mp-die',
        isRolling ? 'is-rolling' : '',
        isLanding ? 'is-landing' : '',
        dieIndex === 1 ? 'mp-die--second' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`Dado ${value}`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={[
            'mp-die__cell',
            pips.includes(idx) ? 'has-pip' : '',
            value === 1 && idx === 4 ? 'is-ace' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      ))}
    </div>
  );
}

export function DiceView({ dice = [1, 1], isRolling = false }) {
  const [displayDice, setDisplayDice] = useState(dice);
  const [isLanding, setIsLanding] = useState(false);
  const prevRollingRef = useRef(isRolling);
  const prevDiceKeyRef = useRef(`${dice[0]}-${dice[1]}`);

  useEffect(() => {
    if (!isRolling) {
      setDisplayDice(dice);
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setDisplayDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 75);

    return () => window.clearInterval(intervalId);
  }, [isRolling, dice]);

  useEffect(() => {
    const diceKey = `${dice[0]}-${dice[1]}`;
    const stoppedRolling = prevRollingRef.current && !isRolling;
    const changedExternally =
      !isRolling && prevDiceKeyRef.current !== diceKey;

    prevRollingRef.current = isRolling;
    prevDiceKeyRef.current = diceKey;

    if (stoppedRolling || changedExternally) {
      setIsLanding(true);
      const timerId = window.setTimeout(() => setIsLanding(false), 420);
      return () => window.clearTimeout(timerId);
    }

    return undefined;
  }, [isRolling, dice]);

  const sum = displayDice[0] + displayDice[1];
  const isDoubles = !isRolling && displayDice[0] === displayDice[1];

  return (
    <div className="mp-dice-wrap">
      <div
        className="mp-dice-pair"
        role="status"
        aria-label={`Dados: ${dice[0]} y ${dice[1]}`}
      >
        <DieFace
          value={displayDice[0]}
          isRolling={isRolling}
          isLanding={isLanding}
          dieIndex={0}
        />
        <DieFace
          value={displayDice[1]}
          isRolling={isRolling}
          isLanding={isLanding}
          dieIndex={1}
        />
      </div>

      {!isRolling && (
        <div className="mp-dice-readout">
          <span className="mp-dice-sum-pill mono-num">Total: {sum}</span>
          {isDoubles && (
            <span className="mp-dice-doubles-pill">¡Dobles!</span>
          )}
        </div>
      )}
    </div>
  );
}
