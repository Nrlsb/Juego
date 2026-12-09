export function normalizeSearch(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function flattenCountriesToPlayers(countriesData = []) {
  const seen = new Set();
  const list = [];

  for (const country of countriesData) {
    if (!country) continue;
    const divisions = [
      { div: country.tier1, tier: 1 },
      { div: country.tier2, tier: 2 },
    ];

    for (const { div, tier } of divisions) {
      if (!div?.clubs) continue;
      for (const club of div.clubs) {
        if (!Array.isArray(club.players)) continue;
        for (let idx = 0; idx < club.players.length; idx += 1) {
          const p = club.players[idx];
          if (!p?.name) continue;
          const playerId = p.id || `${club.id}_${idx}_${normalizeSearch(p.name).replace(/\s+/g, '_')}`;
          if (seen.has(playerId)) continue;
          seen.add(playerId);

          list.push({
            id: playerId,
            name: p.name,
            searchKey: normalizeSearch(`${p.name} ${club.name} ${country.name} ${p.nat || ''}`),
            pos: p.pos || 'MID',
            role: p.role || p.pos || 'MED',
            age: Number(p.age) || 24,
            nat: String(p.nat || '').toUpperCase() || '---',
            ovr: Number(p.ovr) || 70,
            clubId: club.id,
            clubName: club.name,
            clubShort: club.shortName || club.name.slice(0, 3).toUpperCase(),
            clubLogo: club.logo || null,
            countryCode: country.code,
            countryName: country.name,
            countryFlag: country.flag || '',
            continent: country.continent || 'america',
            leagueName: div.name || country.name,
            tier,
          });
        }
      }
    }
  }

  return list;
}

export function getSecretCandidates(allPlayers, { region = 'all' } = {}) {
  const tier1 = allPlayers.filter((p) => {
    if (p.tier !== 1) return false;
    if (region === 'america' && p.continent !== 'america') return false;
    if (region === 'europe' && p.continent !== 'europe') return false;
    return true;
  });

  const sorted = [...tier1].sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id));
  const recognizable = sorted.filter((p) => p.ovr >= 75);
  if (recognizable.length >= 40) {
    return recognizable.sort((a, b) => a.id.localeCompare(b.id));
  }
  return sorted.slice(0, Math.max(40, Math.ceil(sorted.length * 0.35))).sort((a, b) => a.id.localeCompare(b.id));
}

export function pickDailyPlayer(candidates, dateKey) {
  if (!candidates || candidates.length === 0) return null;
  let hash = 2166136261;
  const seed = `la-mesa-futbolista-${dateKey}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % candidates.length;
  return candidates[index];
}

export function evaluatePlayerGuess(guess, target) {
  const natStatus = guess.nat === target.nat ? 'exact' : 'miss';

  let leagueStatus = 'miss';
  if (guess.countryCode === target.countryCode && guess.tier === target.tier) {
    leagueStatus = 'exact';
  } else if (guess.countryCode === target.countryCode || guess.continent === target.continent) {
    leagueStatus = 'close';
  }

  const clubStatus = guess.clubId === target.clubId ? 'exact' : 'miss';

  let posStatus = 'miss';
  if (guess.role === target.role && guess.pos === target.pos) {
    posStatus = 'exact';
  } else if (guess.pos === target.pos) {
    posStatus = 'close';
  }

  const ageDiff = target.age - guess.age;
  const ageStatus =
    ageDiff === 0 ? 'exact' : Math.abs(ageDiff) <= 2 ? 'close' : 'miss';
  const ageDir = ageDiff > 0 ? 'up' : ageDiff < 0 ? 'down' : 'eq';

  const ovrDiff = target.ovr - guess.ovr;
  const ovrStatus =
    ovrDiff === 0 ? 'exact' : Math.abs(ovrDiff) <= 2 ? 'close' : 'miss';
  const ovrDir = ovrDiff > 0 ? 'up' : ovrDiff < 0 ? 'down' : 'eq';

  const isExactPlayer = guess.id === target.id;

  return {
    guess: {
      id: guess.id,
      name: guess.name,
      nat: guess.nat,
      countryFlag: guess.countryFlag,
      leagueName: guess.leagueName,
      clubName: guess.clubName,
      clubLogo: guess.clubLogo,
      pos: guess.pos,
      role: guess.role,
      age: guess.age,
      ovr: guess.ovr,
    },
    isExactPlayer,
    cells: {
      nat: { label: guess.nat, status: natStatus },
      league: { label: `${guess.countryFlag} ${guess.leagueName}`, status: leagueStatus },
      club: { label: guess.clubShort || guess.clubName, full: guess.clubName, status: clubStatus },
      pos: { label: `${guess.pos} (${guess.role})`, status: posStatus },
      age: { label: String(guess.age), status: ageStatus, dir: ageDir },
      ovr: { label: String(guess.ovr), status: ovrStatus, dir: ovrDir },
    },
  };
}

export function buildShareEmojiText(evaluations, dateKey, won) {
  const mapEmoji = (status) =>
    status === 'exact' ? '🟩' : status === 'close' ? '🟨' : '⬜';

  const rows = evaluations.map((ev) => {
    const c = ev.cells;
    return [
      mapEmoji(c.nat.status),
      mapEmoji(c.league.status),
      mapEmoji(c.club.status),
      mapEmoji(c.pos.status),
      mapEmoji(c.age.status),
      mapEmoji(c.ovr.status),
    ].join('');
  });

  const scoreLabel = won ? `${evaluations.length}/6` : 'X/6';
  return `⚽ La Mesa · Futbolista del Día (${dateKey}) ${scoreLabel}\n\n${rows.join('\n')}`;
}
