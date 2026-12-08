export function normalizeTitle(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.,¡!¿?"'():;-]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function stripLeadingArticle(normalized) {
  if (!normalized) return '';
  return normalized
    .replace(/^(el|la|los|las|un|una|unos|unas|the|a|an)\s+/i, '')
    .trim();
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

export function isCorrectMovieGuess(guess, movie) {
  const cleanGuess = normalizeTitle(guess);
  if (!cleanGuess || !movie) return false;

  const guessNoArticle = stripLeadingArticle(cleanGuess);
  const guessDigits = extractDigits(cleanGuess);

  const candidates = [movie.title, ...(movie.aliases || [])]
    .map(normalizeTitle)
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

export function buildMaskedTitle(title) {
  if (!title || typeof title !== 'string') return '';
  return title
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

export function getMediaType(item) {
  return item?.mediaType === 'series' ? 'series' : 'movie';
}

export function buildMovieHints(movie) {
  if (!movie) return [];
  const isSeries = getMediaType(movie) === 'series';
  return [
    { level: 1, label: 'Emojis', text: movie.emojis },
    { level: 2, label: 'Sinopsis críptica', text: movie.synopsis },
    { level: 3, label: 'Año y género', text: `${movie.year} · ${movie.genre}` },
    {
      level: 4,
      label: isSeries ? 'Creador y personajes' : 'Dirección y personajes',
      text: `${isSeries ? 'Creada por' : 'Dir.'} ${movie.director} · ${movie.castOrCharacters}`,
    },
    {
      level: 5,
      label: 'Letras del título',
      text: buildMaskedTitle(movie.title),
    },
  ];
}

export function calculateMoviePoints({ guessed, hintsRevealed = 1, speedBonus = 0 }) {
  if (!guessed) return 0;
  const base = Math.max(20, 120 - hintsRevealed * 20);
  return base + speedBonus;
}

export function shuffleMovies(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildMultipleChoiceOptions(targetMovie, allMovies, count = 4) {
  if (!targetMovie) return [];
  const targetType = getMediaType(targetMovie);
  const others = allMovies.filter((m) => m.id !== targetMovie.id);
  const sameType = others.filter((m) => getMediaType(m) === targetType);
  const sameTypeAndCategory = shuffleMovies(
    sameType.filter((m) => m.category === targetMovie.category)
  );
  const sameTypeOtherCategory = shuffleMovies(
    sameType.filter((m) => m.category !== targetMovie.category)
  );
  const differentType = shuffleMovies(
    others.filter((m) => getMediaType(m) !== targetType)
  );

  const distractors = [
    ...sameTypeAndCategory,
    ...sameTypeOtherCategory,
    ...differentType,
  ].slice(0, Math.max(0, count - 1));

  return shuffleMovies([targetMovie, ...distractors]).map((m) => ({
    id: m.id,
    title: m.title,
    year: m.year,
  }));
}

export function filterMoviesByConfig(
  movies,
  { categoryIds, era = 'all', mediaType = 'all' } = {}
) {
  const byType =
    mediaType === 'movie' || mediaType === 'series'
      ? movies.filter((m) => getMediaType(m) === mediaType)
      : movies;

  const typeBase = byType.length > 0 ? byType : movies;

  const byCategory =
    Array.isArray(categoryIds) && categoryIds.length > 0
      ? typeBase.filter((m) => categoryIds.includes(m.category))
      : typeBase;

  const base = byCategory.length > 0 ? byCategory : typeBase;

  if (era === 'recent') {
    const recent = base.filter((m) => m.year >= 2020);
    return recent.length > 0 ? recent : base;
  }

  if (era === 'classic') {
    const classic = base.filter((m) => m.year < 2020);
    return classic.length > 0 ? classic : base;
  }

  return base;
}
