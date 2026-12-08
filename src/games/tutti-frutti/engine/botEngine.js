import { BOT_DICTIONARY, GENERIC_FALLBACK_WORDS } from '../data/botDictionary';
import { normalizeAnswer } from './scoring';

const DIFFICULTY_PROFILE = {
  facil: {
    fillRate: 0.62,
    preferUncommon: false,
  },
  normal: {
    fillRate: 0.82,
    preferUncommon: false,
  },
  dificil: {
    fillRate: 0.96,
    preferUncommon: true,
  },
};

function pickCandidate(candidates, preferUncommon, alreadyUsedNormalized) {
  if (!candidates || candidates.length === 0) return '';

  const unused = candidates.filter(
    (word) => !alreadyUsedNormalized.has(normalizeAnswer(word))
  );
  const pool = unused.length > 0 ? unused : candidates;

  if (preferUncommon && pool.length > 1) {
    // Los últimos elementos suelen ser opciones menos obvias
    const tailStart = Math.floor(pool.length / 2);
    const tail = pool.slice(tailStart);
    return tail[Math.floor(Math.random() * tail.length)];
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

export function generateBotAnswers(
  categories,
  letter,
  difficulty = 'normal',
  existingBotAnswers = []
) {
  const profile = DIFFICULTY_PROFILE[difficulty] || DIFFICULTY_PROFILE.normal;
  const upperLetter = String(letter || 'A').toUpperCase();
  const answers = {};

  for (const category of categories) {
    const shouldAnswer = Math.random() <= profile.fillRate;
    if (!shouldAnswer) {
      answers[category.id] = '';
      continue;
    }

    const categoryDict = BOT_DICTIONARY[category.id];
    const candidates =
      (categoryDict && categoryDict[upperLetter]) ||
      GENERIC_FALLBACK_WORDS[upperLetter] ||
      [];

    const usedInCategory = new Set(
      existingBotAnswers
        .map((botAns) => normalizeAnswer(botAns?.[category.id] || ''))
        .filter(Boolean)
    );

    answers[category.id] = pickCandidate(
      candidates,
      profile.preferUncommon,
      usedInCategory
    );
  }

  return answers;
}
