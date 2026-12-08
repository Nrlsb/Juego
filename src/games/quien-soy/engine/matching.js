export function normalizeGuess(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.,¡!¿?"'()-]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function stripLeadingArticle(normalized) {
  if (!normalized) return '';
  return normalized.replace(/^(el|la|los|las|un|una|unos|unas)\s+/i, '').trim();
}

function extractDigits(text) {
  return (text.match(/\d+/g) || []).join(',');
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function isCorrectGuess(guess, card) {
  const cleanGuess = normalizeGuess(guess);
  if (!cleanGuess || !card) return false;

  const guessNoArticle = stripLeadingArticle(cleanGuess);
  const guessDigits = extractDigits(cleanGuess);
  const candidates = [card.name, ...(card.aliases || [])]
    .map(normalizeGuess)
    .filter(Boolean);

  return candidates.some((candidate) => {
    const candidateNoArticle = stripLeadingArticle(candidate);
    if (
      cleanGuess === candidate ||
      cleanGuess === candidateNoArticle ||
      (guessNoArticle && guessNoArticle === candidateNoArticle)
    ) {
      return true;
    }

    if (
      candidateNoArticle.length >= 6 &&
      guessNoArticle.length >= 5 &&
      guessDigits === extractDigits(candidate)
    ) {
      return levenshtein(guessNoArticle, candidateNoArticle) <= 1;
    }

    return false;
  });
}

export function shuffleCards(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function calculateClassicPoints({ guessed, hintsUsed = 0 }) {
  if (!guessed) return 0;
  return Math.max(20, 100 - hintsUsed * 20);
}

export function buildMaskedName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .split(/\s+/)
    .map((word) => {
      const chars = Array.from(word);
      let firstAlphaSeen = false;
      return chars
        .map((ch) => {
          const isAlphaNum = /[\p{L}\p{N}]/u.test(ch);
          if (!isAlphaNum) return ch;
          if (!firstAlphaSeen) {
            firstAlphaSeen = true;
            return ch;
          }
          return '_';
        })
        .join(' ');
    })
    .join('   ');
}

export function buildMultipleChoiceOptions(targetCard, allCards, count = 4) {
  if (!targetCard) return [];
  const others = (allCards || []).filter((c) => c.id !== targetCard.id);
  const sameCategory = shuffleCards(
    others.filter((c) => c.category === targetCard.category)
  );
  const otherCategories = shuffleCards(
    others.filter((c) => c.category !== targetCard.category)
  );

  const distractors = [...sameCategory, ...otherCategories].slice(
    0,
    Math.max(0, count - 1)
  );

  return shuffleCards([targetCard, ...distractors]).map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
  }));
}

export function evaluateSoloQuestion(question, card) {
  if (!question || !card) return false;
  if (question.dynamic === 'multiword') {
    const cleaned = stripLeadingArticle(normalizeGuess(card.name));
    return cleaned.includes(' ');
  }
  if (question.dynamic === 'firstHalfAZ') {
    const cleaned = stripLeadingArticle(normalizeGuess(card.name));
    return /^[a-m]/.test(cleaned);
  }
  return Boolean(card.traits?.[question.trait]);
}

export function calculateSoloPoints({
  guessed,
  hintsUsed = 0,
  hiddenCategory = false,
  streakBefore = 0,
}) {
  if (!guessed) {
    return { total: 0, base: 0, mysteryBonus: 0, streakBonus: 0 };
  }
  const base = Math.max(20, 100 - hintsUsed * 20);
  const mysteryBonus = hiddenCategory ? 20 : 0;
  const streakBonus = streakBefore >= 2 ? 10 : 0;
  return {
    total: base + mysteryBonus + streakBonus,
    base,
    mysteryBonus,
    streakBonus,
  };
}
