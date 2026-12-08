export function normalizeAnswer(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function startsWithRoundLetter(text, letter) {
  const normalized = normalizeAnswer(text);
  const target = normalizeAnswer(letter);
  if (!normalized || !target) return false;
  return normalized.startsWith(target);
}

/**
 * Calcula los puntajes y estados de una ronda de Tutti Frutti.
 *
 * Reglas:
 * - Respuesta vacía -> 0 pts ('empty')
 * - Empieza con otra letra (salvo override manual true) -> 0 pts ('invalid')
 * - Rechazada manualmente en revisión -> 0 pts ('rejected')
 * - Válida y única en la categoría -> 10 pts ('unique')
 * - Válida y repetida por 2+ jugadores -> 5 pts ('repeated')
 */
export function computeRoundScores(
  players,
  categories,
  letter,
  answersByPlayer,
  manualOverrides = {}
) {
  const cells = {};
  const totalsByPlayer = {};

  for (const player of players) {
    totalsByPlayer[player.id] = 0;
    cells[player.id] = {};
  }

  for (const category of categories) {
    const validEntries = [];

    for (const player of players) {
      const rawValue = answersByPlayer?.[player.id]?.[category.id] ?? '';
      const normalized = normalizeAnswer(rawValue);
      const cellKey = `${player.id}:${category.id}`;
      const override = manualOverrides[cellKey];

      if (!normalized) {
        cells[player.id][category.id] = {
          raw: '',
          normalized: '',
          status: 'empty',
          points: 0,
          isValid: false,
        };
        continue;
      }

      const matchesLetter = startsWithRoundLetter(normalized, letter);
      const isValid =
        override === true ? true : override === false ? false : matchesLetter;

      if (!isValid) {
        cells[player.id][category.id] = {
          raw: rawValue.trim(),
          normalized,
          status: override === false ? 'rejected' : 'invalid',
          points: 0,
          isValid: false,
        };
        continue;
      }

      validEntries.push({
        playerId: player.id,
        raw: rawValue.trim(),
        normalized,
      });
    }

    const frequency = new Map();
    for (const entry of validEntries) {
      frequency.set(entry.normalized, (frequency.get(entry.normalized) || 0) + 1);
    }

    for (const entry of validEntries) {
      const count = frequency.get(entry.normalized) || 1;
      const isRepeated = count > 1;
      const points = isRepeated ? 5 : 10;

      cells[entry.playerId][category.id] = {
        raw: entry.raw,
        normalized: entry.normalized,
        status: isRepeated ? 'repeated' : 'unique',
        points,
        isValid: true,
      };
      totalsByPlayer[entry.playerId] += points;
    }
  }

  return {
    cells,
    totalsByPlayer,
  };
}
