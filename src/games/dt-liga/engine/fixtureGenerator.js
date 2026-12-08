import { createSeededRng } from './squadBuilder.js';

export function shuffleWithRng(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Genera calendario Round Robin (método del círculo) con alternancia local/visitante.
 * Retorna array de rondas (cada ronda es array de fixtures).
 */
export function generateRoundRobin(clubIds, { doubleLeg = true, seed = Date.now() } = {}) {
  const rng = createSeededRng(seed);
  const teams = shuffleWithRng(clubIds, rng);
  if (teams.length < 2) return [];

  const hasBye = teams.length % 2 === 1;
  if (hasBye) teams.push('__BYE__');

  const n = teams.length;
  const half = n / 2;
  const firstHalfRounds = [];
  const rotating = teams.slice(1);

  for (let roundIdx = 0; roundIdx < n - 1; roundIdx += 1) {
    const roundList = [teams[0], ...rotating];
    const matches = [];

    for (let i = 0; i < half; i += 1) {
      const t1 = roundList[i];
      const t2 = roundList[n - 1 - i];
      if (t1 === '__BYE__' || t2 === '__BYE__') continue;

      const flip = (roundIdx + i) % 2 === 1;
      const homeId = flip ? t2 : t1;
      const awayId = flip ? t1 : t2;
      matches.push({
        id: `r${roundIdx + 1}-${homeId}-${awayId}`,
        round: roundIdx + 1,
        homeId,
        awayId,
        played: false,
        homeGoals: null,
        awayGoals: null,
        events: [],
        stats: null,
      });
    }

    firstHalfRounds.push(matches);
    rotating.unshift(rotating.pop());
  }

  const orderedFirst = shuffleWithRng(firstHalfRounds, rng).map((matches, idx) =>
    matches.map((m) => ({
      ...m,
      round: idx + 1,
      id: `r${idx + 1}-${m.homeId}-${m.awayId}`,
    }))
  );

  if (!doubleLeg) {
    return orderedFirst;
  }

  const baseLen = orderedFirst.length;
  const secondHalf = orderedFirst.map((matches, idx) => {
    const roundNum = baseLen + idx + 1;
    return matches.map((m) => ({
      id: `r${roundNum}-${m.awayId}-${m.homeId}`,
      round: roundNum,
      homeId: m.awayId,
      awayId: m.homeId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      events: [],
      stats: null,
    }));
  });

  return [...orderedFirst, ...secondHalf];
}
