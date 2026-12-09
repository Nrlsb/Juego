import {
  autoPickLineup,
  calculateClubRatings,
  clamp,
  createSeededRng,
  estimatePlayerValue,
  generateYouthOrFillPlayer,
} from './squadBuilder.js';

export const MAX_TRANSFER_LOG = 250;

export function createTransferRecord({
  seasonYear = 2026,
  round = 1,
  playerName,
  playerPos = 'MID',
  playerRole = 'CM',
  playerOvr = 70,
  playerAge = 24,
  fromClubId = null,
  fromClubName = 'Exterior',
  fromClubShort = 'EXT',
  fromCountryCode = '',
  fromCountryFlag = '',
  toClubId = null,
  toClubName = 'Exterior',
  toClubShort = 'EXT',
  toCountryCode = '',
  toCountryFlag = '',
  fee = 0,
  isUserInvolved = false,
  type = 'ai_world',
}) {
  return {
    id: `tr-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
    seasonYear,
    round,
    playerName,
    playerPos,
    playerRole: playerRole || playerPos,
    playerOvr,
    playerAge,
    fromClubId,
    fromClubName,
    fromClubShort,
    fromCountryCode,
    fromCountryFlag,
    toClubId,
    toClubName,
    toClubShort,
    toCountryCode,
    toCountryFlag,
    fee: Math.round((Number(fee) || 0) * 10) / 10,
    isUserInvolved: Boolean(isUserInvolved),
    type,
  };
}

export function recordTransfer(career, entry) {
  if (!career) return;
  if (!Array.isArray(career.transfers)) {
    career.transfers = [];
  }
  const normalized = entry?.id ? entry : createTransferRecord(entry);
  career.transfers.unshift(normalized);
  if (career.transfers.length > MAX_TRANSFER_LOG) {
    career.transfers = career.transfers.slice(0, MAX_TRANSFER_LOG);
  }
}

function shuffleIndices(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateCompactSchedule(clubCount, doubleLeg = true, seed = 'world') {
  if (clubCount < 2) return [];
  const rng = createSeededRng(seed);
  const indices = shuffleIndices(
    Array.from({ length: clubCount }, (_, i) => i),
    rng
  );
  if (indices.length % 2 === 1) {
    indices.push(-1);
  }

  const n = indices.length;
  const half = n / 2;
  const firstHalf = [];
  const rotating = indices.slice(1);

  for (let roundIdx = 0; roundIdx < n - 1; roundIdx += 1) {
    const line = [indices[0], ...rotating];
    const pairs = [];
    for (let i = 0; i < half; i += 1) {
      const a = line[i];
      const b = line[n - 1 - i];
      if (a === -1 || b === -1) continue;
      const flip = (roundIdx + i) % 2 === 1;
      pairs.push(flip ? [b, a] : [a, b]);
    }
    firstHalf.push(pairs);
    rotating.unshift(rotating.pop());
  }

  const orderedFirst = shuffleIndices(firstHalf, rng);
  if (!doubleLeg) return orderedFirst;

  const secondHalf = orderedFirst.map((pairs) => pairs.map(([h, a]) => [a, h]));
  return [...orderedFirst, ...secondHalf];
}

function buildWorldClub(c) {
  const keyPlayers = [...(c.players || [])]
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 8)
    .map((p) => ({
      id: p.id,
      name: p.name,
      pos: p.pos,
      role: p.role || p.pos,
      age: p.age,
      ovr: p.ovr,
      pot: p.pot,
      value: p.value,
      goals: 0,
      assists: 0,
    }));

  const squadValue =
    Math.round((c.players || []).reduce((acc, p) => acc + (p.value || 0), 0) * 10) / 10;

  return {
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    logo: c.logo || null,
    colors: c.colors || ['#183A30', '#E3A524'],
    prestige: c.prestige || 70,
    ovr: c.ratings?.overall || c.baseOvr || 70,
    baseOvr: c.baseOvr || 70,
    budget: c.budget ?? 12,
    squadValue,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    pts: 0,
    form: [],
    titles: 0,
    keyPlayers,
  };
}

export function createWorldState({
  allCountriesData = [],
  excludeCountryCode,
  doubleLeg = true,
  seasonYear = 2026,
}) {
  const leagues = {};

  for (const country of allCountriesData) {
    if (!country || country.code === excludeCountryCode || !country.tier1?.clubs?.length) {
      continue;
    }
    const clubs = country.tier1.clubs.map(buildWorldClub);
    const schedule = generateCompactSchedule(
      clubs.length,
      doubleLeg,
      `${country.code}-world-${seasonYear}`
    );

    leagues[country.code] = {
      countryCode: country.code,
      countryName: country.name,
      countryFlag: country.flag,
      continent: country.continent,
      leagueName: country.tier1.name,
      continentalSpots: country.tier1.continentalSpots || 4,
      relegationDirect: country.tier1.relegationDirect || 2,
      totalRounds: schedule.length,
      playedRounds: 0,
      schedule,
      lastRoundResults: [],
      champion: null,
      seasonFinalized: false,
      clubs,
    };
  }

  return {
    leagues,
    history: [],
  };
}

function sampleGoals(expected) {
  const lambda = clamp(expected, 0.25, 3.6);
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= Math.random();
  } while (p > L && k < 7);
  return Math.max(0, k - 1);
}

function pickWeightedPlayer(players, preferForGoal = true) {
  if (!players?.length) return null;
  const weights = players.map((p) => {
    if (p.pos === 'GK') return 0.02;
    if (preferForGoal) {
      if (p.pos === 'FWD') return 4.5;
      if (p.pos === 'MID') return 2.1;
      return 0.55;
    }
    if (p.pos === 'MID') return 3.6;
    if (p.pos === 'FWD') return 2.4;
    return 0.9;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return players[0];
  let roll = Math.random() * total;
  for (let i = 0; i < players.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return players[i];
  }
  return players[0];
}

export function simulateWorldLeagueRound(league) {
  if (!league || !Array.isArray(league.schedule)) return;
  const roundPairs = league.schedule[league.playedRounds];
  if (!roundPairs) return;

  const roundResults = [];

  for (const [hIdx, aIdx] of roundPairs) {
    const home = league.clubs[hIdx];
    const away = league.clubs[aIdx];
    if (!home || !away) continue;

    const diff = (home.ovr + 2.2 - away.ovr) / 11;
    const homeExp = clamp(1.36 + diff * 0.62, 0.35, 3.3);
    const awayExp = clamp(1.12 - diff * 0.55, 0.28, 3.0);

    const homeGoals = sampleGoals(homeExp);
    const awayGoals = sampleGoals(awayExp);

    home.played += 1;
    away.played += 1;
    home.gf += homeGoals;
    home.ga += awayGoals;
    away.gf += awayGoals;
    away.ga += homeGoals;

    if (homeGoals > awayGoals) {
      home.won += 1;
      home.pts += 3;
      home.form = [...(home.form || []), 'G'].slice(-5);
      away.lost += 1;
      away.form = [...(away.form || []), 'P'].slice(-5);
    } else if (awayGoals > homeGoals) {
      away.won += 1;
      away.pts += 3;
      away.form = [...(away.form || []), 'G'].slice(-5);
      home.lost += 1;
      home.form = [...(home.form || []), 'P'].slice(-5);
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.pts += 1;
      away.pts += 1;
      home.form = [...(home.form || []), 'E'].slice(-5);
      away.form = [...(away.form || []), 'E'].slice(-5);
    }

    for (let g = 0; g < homeGoals; g += 1) {
      const scorer = pickWeightedPlayer(home.keyPlayers, true);
      if (scorer) scorer.goals = (scorer.goals || 0) + 1;
      if (Math.random() < 0.72) {
        const assister = pickWeightedPlayer(home.keyPlayers, false);
        if (assister && assister.id !== scorer?.id) {
          assister.assists = (assister.assists || 0) + 1;
        }
      }
    }

    for (let g = 0; g < awayGoals; g += 1) {
      const scorer = pickWeightedPlayer(away.keyPlayers, true);
      if (scorer) scorer.goals = (scorer.goals || 0) + 1;
      if (Math.random() < 0.72) {
        const assister = pickWeightedPlayer(away.keyPlayers, false);
        if (assister && assister.id !== scorer?.id) {
          assister.assists = (assister.assists || 0) + 1;
        }
      }
    }

    roundResults.push({
      homeId: home.id,
      awayId: away.id,
      homeName: home.name,
      awayName: away.name,
      homeShort: home.shortName,
      awayShort: away.shortName,
      homeGoals,
      awayGoals,
    });
  }

  league.lastRoundResults = roundResults;
  league.playedRounds += 1;
}

export function getWorldLeagueStandings(league) {
  if (!league?.clubs) return [];
  const rows = league.clubs.map((c) => ({
    clubId: c.id,
    name: c.name,
    shortName: c.shortName,
    logo: c.logo || null,
    colors: c.colors,
    ovr: c.ovr,
    prestige: c.prestige,
    squadValue: c.squadValue,
    titles: c.titles || 0,
    played: c.played || 0,
    won: c.won || 0,
    drawn: c.drawn || 0,
    lost: c.lost || 0,
    gf: c.gf || 0,
    ga: c.ga || 0,
    gd: (c.gf || 0) - (c.ga || 0),
    pts: c.pts || 0,
    form: (c.form || []).slice(-5),
  }));

  rows.sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    if (b.won !== a.won) return b.won - a.won;
    return a.name.localeCompare(b.name);
  });

  return rows.map((r, idx) => ({ ...r, pos: idx + 1 }));
}

export function getWorldLeagueLeaders(league) {
  if (!league?.clubs) return { scorers: [], assisters: [] };
  const all = [];
  for (const club of league.clubs) {
    for (const p of club.keyPlayers || []) {
      if ((p.goals || 0) > 0 || (p.assists || 0) > 0) {
        all.push({
          playerId: p.id,
          name: p.name,
          pos: p.pos,
          ovr: p.ovr,
          clubId: club.id,
          clubName: club.name,
          clubShort: club.shortName,
          goals: p.goals || 0,
          assists: p.assists || 0,
        });
      }
    }
  }
  return {
    scorers: [...all]
      .filter((p) => p.goals > 0)
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists || b.ovr - a.ovr)
      .slice(0, 10),
    assisters: [...all]
      .filter((p) => p.assists > 0)
      .sort((a, b) => b.assists - a.assists || b.goals - a.goals || b.ovr - a.ovr)
      .slice(0, 10),
  };
}

export function syncWorldLeaguesToCareerProgress(career) {
  if (!career?.world?.leagues) return;
  const userDiv = career.userTier === 1 ? career.tier1 : career.tier2;
  const userTotalRounds = Math.max(1, userDiv?.fixtures?.length || 18);
  const progress = Math.min(1, (career.currentRound || 0) / userTotalRounds);

  for (const league of Object.values(career.world.leagues)) {
    const targetRounds = Math.min(
      league.totalRounds || 0,
      Math.round(progress * (league.totalRounds || 0))
    );
    while ((league.playedRounds || 0) < targetRounds) {
      simulateWorldLeagueRound(league);
    }
  }
}

export function finishWorldLeaguesSeason(career) {
  if (!career?.world?.leagues) return;
  const championsSnapshot = [];

  for (const league of Object.values(career.world.leagues)) {
    while ((league.playedRounds || 0) < (league.totalRounds || 0)) {
      simulateWorldLeagueRound(league);
    }
    const standings = getWorldLeagueStandings(league);
    const champRow = standings[0];
    if (champRow) {
      if (!league.seasonFinalized) {
        const champClub = league.clubs.find((c) => c.id === champRow.clubId);
        if (champClub) {
          champClub.titles = (champClub.titles || 0) + 1;
        }
        league.seasonFinalized = true;
      }
      league.champion = {
        clubId: champRow.clubId,
        name: champRow.name,
        shortName: champRow.shortName,
        pts: champRow.pts,
      };
      championsSnapshot.push({
        countryCode: league.countryCode,
        leagueName: league.leagueName,
        championName: champRow.name,
        pts: champRow.pts,
      });
    }
  }

  if (!Array.isArray(career.world.history)) {
    career.world.history = [];
  }
  const alreadyLogged = career.world.history.some((h) => h.seasonYear === career.seasonYear);
  if (!alreadyLogged && championsSnapshot.length > 0) {
    career.world.history.push({
      seasonYear: career.seasonYear,
      champions: championsSnapshot,
    });
  }
}

export function startNextWorldSeason(career) {
  if (!career?.world?.leagues) return;

  for (const league of Object.values(career.world.leagues)) {
    for (const club of league.clubs) {
      club.played = 0;
      club.won = 0;
      club.drawn = 0;
      club.lost = 0;
      club.gf = 0;
      club.ga = 0;
      club.pts = 0;
      club.form = [];
      club.budget =
        Math.round(((club.budget || 10) + 8 + (club.prestige || 70) * 0.25) * 10) / 10;

      const updatedPlayers = [];
      for (const p of club.keyPlayers || []) {
        const nextAge = (p.age || 25) + 1;
        if (nextAge >= 38) {
          const regen = generateYouthOrFillPlayer({
            countryCode: league.countryCode,
            clubId: club.id,
            pos: p.pos,
            targetOvr: clamp((club.baseOvr || 72) - 2, 62, 82),
            idx: updatedPlayers.length + Math.floor(Math.random() * 500),
            isYouth: true,
          });
          updatedPlayers.push({
            id: regen.id,
            name: regen.name,
            pos: regen.pos,
            role: regen.role || regen.pos,
            age: regen.age,
            ovr: regen.ovr,
            pot: regen.pot,
            value: regen.value,
            goals: 0,
            assists: 0,
          });
          continue;
        }
        let nextOvr = p.ovr;
        if (nextAge <= 23 && p.ovr < (p.pot || p.ovr)) {
          nextOvr = Math.min(p.pot, p.ovr + 1 + Math.floor(Math.random() * 2));
        } else if (nextAge >= 32) {
          nextOvr = Math.max(58, p.ovr - (nextAge >= 34 ? 2 : 1));
        }
        updatedPlayers.push({
          ...p,
          age: nextAge,
          ovr: nextOvr,
          value: estimatePlayerValue(nextOvr, nextAge, p.pot || nextOvr),
          goals: 0,
          assists: 0,
        });
      }
      club.keyPlayers = updatedPlayers;
      const kpSum = updatedPlayers.reduce((acc, p) => acc + (p.value || 0), 0);
      club.squadValue = Math.round(Math.max(club.squadValue || 0, kpSum * 1.45) * 10) / 10;
    }

    league.playedRounds = 0;
    league.lastRoundResults = [];
    league.champion = null;
    league.seasonFinalized = false;
    league.schedule = generateCompactSchedule(
      league.clubs.length,
      Boolean(career.doubleLeg),
      `${league.countryCode}-world-${career.seasonYear}`
    );
    league.totalRounds = league.schedule.length;
  }

  simulateAiTransfersForRound(career, { intensity: 'preseason', isWindowOpen: true });
}

function pushHeadline(career, text) {
  if (!Array.isArray(career.news)) career.news = [];
  career.news.unshift(text);
  career.news = career.news.slice(0, 18);
}

function runSingleLocalAiTransfer(career) {
  const poolClubs = [
    ...(career.tier1?.clubs || []).map((c) => ({ club: c, tier: 1 })),
    ...(career.tier2?.clubs || []).map((c) => ({ club: c, tier: 2 })),
  ].filter(({ club }) => club.id !== career.userClubId);

  const buyers = poolClubs.filter(({ club }) => (club.budget || 0) >= 1.5);
  const sellers = poolClubs.filter(({ club }) => (club.players?.length || 0) >= 18);
  if (buyers.length === 0 || sellers.length === 0) return false;

  const buyerPick = buyers[Math.floor(Math.random() * buyers.length)];
  const buyer = buyerPick.club;

  const validSellers = sellers.filter(({ club }) => club.id !== buyer.id);
  if (validSellers.length === 0) return false;
  const sellerPick = validSellers[Math.floor(Math.random() * validSellers.length)];
  const seller = sellerPick.club;

  const gkCount = seller.players.filter((p) => p.pos === 'GK').length;
  const buyerOvr = buyer.ratings?.overall || buyer.baseOvr || 70;
  const maxBudget = buyer.budget * 0.78;

  const candidates = seller.players.filter((p) => {
    if (p.pos === 'GK' && gkCount <= 1) return false;
    const estFee = (p.value || 1) * 1.05;
    return estFee <= maxBudget && p.ovr >= buyerOvr - 4;
  });

  if (candidates.length === 0) return false;
  candidates.sort((a, b) => b.ovr - a.ovr);
  const target = candidates[Math.floor(Math.random() * Math.min(4, candidates.length))];
  const fee = Math.max(0.3, Math.round(target.value * (0.98 + Math.random() * 0.16) * 10) / 10);
  if (fee > buyer.budget) return false;

  const idx = seller.players.findIndex((p) => p.id === target.id);
  if (idx === -1) return false;
  const [moved] = seller.players.splice(idx, 1);

  buyer.budget = Math.round((buyer.budget - fee) * 10) / 10;
  seller.budget = Math.round((seller.budget + fee) * 10) / 10;

  buyer.players.push({
    ...moved,
    id: `${buyer.id}-ai-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    stamina: 100,
    morale: 82,
    yellowCards: 0,
    suspendedRounds: 0,
    injuredRounds: 0,
    seasonStats: { apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, cleanSheets: 0, ratingSum: 0 },
  });

  seller.lineup = autoPickLineup(seller.players, seller.tactics?.formation || '4-3-3');
  seller.ratings = calculateClubRatings(seller);
  buyer.lineup = autoPickLineup(buyer.players, buyer.tactics?.formation || '4-3-3');
  buyer.ratings = calculateClubRatings(buyer);

  recordTransfer(
    career,
    createTransferRecord({
      seasonYear: career.seasonYear,
      round: (career.currentRound || 0) + 1,
      playerName: target.name,
      playerPos: target.pos,
      playerRole: target.role || target.pos,
      playerOvr: target.ovr,
      playerAge: target.age,
      fromClubId: seller.id,
      fromClubName: seller.name,
      fromClubShort: seller.shortName,
      fromCountryCode: career.countryCode,
      fromCountryFlag: career.countryFlag,
      toClubId: buyer.id,
      toClubName: buyer.name,
      toClubShort: buyer.shortName,
      toCountryCode: career.countryCode,
      toCountryFlag: career.countryFlag,
      fee,
      isUserInvolved: false,
      type: 'ai_local',
    })
  );

  if (target.ovr >= 74 || buyerPick.tier === career.userTier) {
    pushHeadline(
      career,
      `Fichaje local: ${buyer.name} compró a ${target.name} (${target.ovr} OVR) de ${seller.name} por €${fee.toFixed(1)}M.`
    );
  }
  return true;
}

function runSingleWorldAiTransfer(career) {
  const leagues = Object.values(career.world?.leagues || {});
  if (leagues.length === 0) return false;

  const allEntries = [];
  for (const lg of leagues) {
    for (const club of lg.clubs) {
      allEntries.push({ club, league: lg });
    }
  }
  if (allEntries.length < 2) return false;

  const richBuyers = allEntries
    .filter(({ club }) => (club.budget || 0) >= 6)
    .sort((a, b) => (b.club.budget || 0) * 1.2 + (b.club.prestige || 70) - ((a.club.budget || 0) * 1.2 + (a.club.prestige || 70)));

  if (richBuyers.length === 0) return false;
  const buyerPool = richBuyers.slice(0, Math.max(8, Math.ceil(richBuyers.length * 0.45)));
  const buyerEntry = buyerPool[Math.floor(Math.random() * buyerPool.length)];
  const buyer = buyerEntry.club;

  const sellers = allEntries.filter(
    ({ club }) => club.id !== buyer.id && (club.keyPlayers?.length || 0) > 4
  );
  if (sellers.length === 0) return false;

  const maxAffordable = buyer.budget * 0.85;
  let picked = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const sellerEntry = sellers[Math.floor(Math.random() * sellers.length)];
    const validTargets = sellerEntry.club.keyPlayers.filter(
      (p) => (p.value || 1) * 1.05 <= maxAffordable && p.ovr >= (buyer.ovr || 70) - 5
    );
    if (validTargets.length > 0) {
      const target = validTargets[Math.floor(Math.random() * validTargets.length)];
      picked = { sellerEntry, target };
      break;
    }
  }

  if (!picked) return false;

  const { sellerEntry, target } = picked;
  const seller = sellerEntry.club;
  const fee = Math.max(0.5, Math.round(target.value * (1 + Math.random() * 0.18) * 10) / 10);
  if (fee > buyer.budget) return false;

  const pIdx = seller.keyPlayers.findIndex((p) => p.id === target.id);
  if (pIdx === -1) return false;
  const [moved] = seller.keyPlayers.splice(pIdx, 1);

  buyer.budget = Math.round((buyer.budget - fee) * 10) / 10;
  seller.budget = Math.round((seller.budget + fee) * 10) / 10;
  buyer.squadValue = Math.round(((buyer.squadValue || 0) + (moved.value || fee)) * 10) / 10;
  seller.squadValue = Math.round(Math.max(2, (seller.squadValue || 0) - (moved.value || fee)) * 10) / 10;

  buyer.keyPlayers.push({
    ...moved,
    id: `${buyer.id}-wtr-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    goals: 0,
    assists: 0,
  });
  buyer.keyPlayers.sort((a, b) => b.ovr - a.ovr);
  if (buyer.keyPlayers.length > 10) {
    buyer.keyPlayers = buyer.keyPlayers.slice(0, 10);
  }

  if (moved.ovr > buyer.ovr) {
    buyer.ovr = clamp(buyer.ovr + 1, 58, 92);
  }
  if (moved.ovr > seller.ovr + 2) {
    seller.ovr = clamp(seller.ovr - 1, 58, 92);
  }

  recordTransfer(
    career,
    createTransferRecord({
      seasonYear: career.seasonYear,
      round: (career.currentRound || 0) + 1,
      playerName: moved.name,
      playerPos: moved.pos,
      playerRole: moved.role || moved.pos,
      playerOvr: moved.ovr,
      playerAge: moved.age,
      fromClubId: seller.id,
      fromClubName: seller.name,
      fromClubShort: seller.shortName,
      fromCountryCode: sellerEntry.league.countryCode,
      fromCountryFlag: sellerEntry.league.countryFlag,
      toClubId: buyer.id,
      toClubName: buyer.name,
      toClubShort: buyer.shortName,
      toCountryCode: buyerEntry.league.countryCode,
      toCountryFlag: buyerEntry.league.countryFlag,
      fee,
      isUserInvolved: false,
      type: 'ai_world',
    })
  );

  if (fee >= 22 || moved.ovr >= 83) {
    pushHeadline(
      career,
      `Mercado Mundial: ${buyer.name} fichó a ${moved.name} (${moved.ovr} OVR) desde ${seller.name} por €${fee.toFixed(1)}M.`
    );
  }
  return true;
}

export function simulateAiTransfersForRound(
  career,
  { intensity = 'normal', isWindowOpen = true } = {}
) {
  if (!career) return;
  if (!career.openMarket && !isWindowOpen && intensity !== 'preseason') return;

  const userDiv = career.userTier === 1 ? career.tier1 : career.tier2;
  const totalRounds = Math.max(10, userDiv?.fixtures?.length || 20);
  const r = career.currentRound || 0;
  const inNaturalWindow =
    r < 4 || (r >= Math.floor(totalRounds / 2) - 1 && r <= Math.floor(totalRounds / 2) + 2);

  if (career.openMarket && intensity === 'normal' && !inNaturalWindow) {
    if (Math.random() > 0.35) return;
    if (career.world?.leagues && Math.random() < 0.65) {
      runSingleWorldAiTransfer(career);
    } else {
      runSingleLocalAiTransfer(career);
    }
    return;
  }

  const localCount = intensity === 'preseason' ? 2 : Math.random() < 0.7 ? 1 : 2;
  const worldCount = intensity === 'preseason' ? 6 : 2 + Math.floor(Math.random() * 2);

  for (let i = 0; i < localCount; i += 1) {
    runSingleLocalAiTransfer(career);
  }
  if (career.world?.leagues) {
    for (let i = 0; i < worldCount; i += 1) {
      runSingleWorldAiTransfer(career);
    }
  }
}

export function syncWorldClubAfterUserBuy(
  career,
  { countryCode, clubId, clubName, playerId, playerName, playerValue = 0, fee = 0 }
) {
  const league = career?.world?.leagues?.[countryCode];
  if (!league) return;
  const seller =
    league.clubs.find((c) => (clubId && c.id === clubId) || (clubName && c.name === clubName)) ||
    null;
  if (!seller) return;

  seller.budget = Math.round(((seller.budget || 0) + fee) * 10) / 10;
  seller.squadValue = Math.round(
    Math.max(2, (seller.squadValue || 0) - (playerValue || fee)) * 10
  ) / 10;
  if (Array.isArray(seller.keyPlayers)) {
    seller.keyPlayers = seller.keyPlayers.filter(
      (p) => p.id !== playerId && p.name !== playerName
    );
  }
}

export function pickRandomWorldBuyer(career, excludeCountryCode) {
  const leagues = Object.values(career?.world?.leagues || {}).filter(
    (lg) => lg.countryCode !== excludeCountryCode && lg.clubs?.length > 0
  );
  if (leagues.length === 0) return null;
  const lg = leagues[Math.floor(Math.random() * leagues.length)];
  const club = lg.clubs[Math.floor(Math.random() * lg.clubs.length)];
  return {
    clubId: club.id,
    clubName: club.name,
    clubShort: club.shortName,
    countryCode: lg.countryCode,
    countryFlag: lg.countryFlag,
  };
}

export function ensureCareerWorld(career, allCountriesData = []) {
  if (!career) return career;
  if (!Array.isArray(career.transfers)) {
    career.transfers = [];
  }
  if (!career.world && allCountriesData.length > 0) {
    career.world = createWorldState({
      allCountriesData,
      excludeCountryCode: career.countryCode,
      doubleLeg: Boolean(career.doubleLeg),
      seasonYear: career.seasonYear || 2026,
    });
    syncWorldLeaguesToCareerProgress(career);
    if (career.transfers.length === 0) {
      simulateAiTransfersForRound(career, { intensity: 'preseason', isWindowOpen: true });
    }
  }
  return career;
}

function buildLocalStandingsMap(division) {
  const map = new Map();
  if (!division?.clubs) return map;

  for (const c of division.clubs) {
    map.set(c.id, { played: 0, pts: 0, gf: 0, ga: 0, won: 0, name: c.name });
  }
  for (const round of division.fixtures || []) {
    for (const m of round) {
      if (!m.played) continue;
      const h = map.get(m.homeId);
      const a = map.get(m.awayId);
      if (!h || !a) continue;
      h.played += 1;
      a.played += 1;
      h.gf += m.homeGoals;
      h.ga += m.awayGoals;
      a.gf += m.awayGoals;
      a.ga += m.homeGoals;
      if (m.homeGoals > m.awayGoals) {
        h.won += 1;
        h.pts += 3;
      } else if (m.awayGoals > m.homeGoals) {
        a.won += 1;
        a.pts += 3;
      } else {
        h.pts += 1;
        a.pts += 1;
      }
    }
  }

  const ordered = Array.from(map.entries()).sort(([, a], [, b]) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.name.localeCompare(b.name);
  });

  ordered.forEach(([clubId, row], idx) => {
    row.pos = idx + 1;
    map.set(clubId, row);
  });
  return map;
}

export function computeWorldClubRanking(career) {
  if (!career) return [];
  const entries = [];

  const historyTitleCount = new Map();
  for (const h of career.history || []) {
    if (h.t1Champion) {
      historyTitleCount.set(h.t1Champion, (historyTitleCount.get(h.t1Champion) || 0) + 1);
    }
  }

  const addLocalDivision = (division, tier) => {
    if (!division?.clubs) return;
    const statsMap = buildLocalStandingsMap(division);
    for (const club of division.clubs) {
      const st = statsMap.get(club.id) || { played: 0, pts: 0, pos: 99 };
      const isUser = club.id === career.userClubId;
      const squadValue =
        Math.round((club.players || []).reduce((acc, p) => acc + (p.value || 0), 0) * 10) / 10;
      const ovr = club.ratings?.overall || club.baseOvr || 70;
      const prestige = club.prestige || ovr;

      let titles = historyTitleCount.get(club.name) || 0;
      let continentalBonus = 0;
      if (isUser && career.trophies) {
        titles =
          (career.trophies.league || 0) +
          (career.trophies.nationalCup || 0) +
          (career.trophies.continentalMain || 0) +
          (career.trophies.continentalSecondary || 0);
        continentalBonus =
          (career.trophies.continentalMain || 0) * 140 +
          (career.trophies.continentalSecondary || 0) * 80;
      }

      const ppg = st.played > 0 ? st.pts / st.played : 1.35;
      const posBonus = st.played >= 3 ? (st.pos === 1 ? 75 : st.pos <= 4 ? 40 : 0) : 0;
      const tierPenalty = tier === 2 ? -140 : 0;
      const rankingPoints = Math.round(
        prestige * 10 + ovr * 9 + ppg * 110 + posBonus + titles * 95 + continentalBonus + tierPenalty
      );

      entries.push({
        clubId: club.id,
        name: club.name,
        shortName: club.shortName,
        logo: club.logo || null,
        colors: club.colors,
        countryCode: career.countryCode,
        countryName: career.countryName,
        countryFlag: career.countryFlag,
        continent: career.continent,
        leagueName: division.name,
        tier,
        ovr,
        prestige,
        squadValue,
        titles,
        leaguePos: st.pos,
        played: st.played,
        pts: st.pts,
        rankingPoints,
        isUser,
      });
    }
  };

  addLocalDivision(career.tier1, 1);
  if (career.userTier === 2) {
    addLocalDivision(career.tier2, 2);
  }

  for (const league of Object.values(career.world?.leagues || {})) {
    const standings = getWorldLeagueStandings(league);
    const posMap = new Map(standings.map((r) => [r.clubId, r.pos]));
    for (const club of league.clubs) {
      const pos = posMap.get(club.id) || 99;
      const ppg = club.played > 0 ? club.pts / club.played : 1.35;
      const posBonus = club.played >= 3 ? (pos === 1 ? 75 : pos <= 4 ? 40 : 0) : 0;
      const titles = club.titles || 0;
      const rankingPoints = Math.round(
        (club.prestige || 70) * 10 +
          (club.ovr || 70) * 9 +
          ppg * 110 +
          posBonus +
          titles * 95
      );

      entries.push({
        clubId: club.id,
        name: club.name,
        shortName: club.shortName,
        logo: club.logo || null,
        colors: club.colors,
        countryCode: league.countryCode,
        countryName: league.countryName,
        countryFlag: league.countryFlag,
        continent: league.continent,
        leagueName: league.leagueName,
        tier: 1,
        ovr: club.ovr || 70,
        prestige: club.prestige || 70,
        squadValue: club.squadValue || 0,
        titles,
        leaguePos: pos,
        played: club.played || 0,
        pts: club.pts || 0,
        rankingPoints,
        isUser: false,
      });
    }
  }

  entries.sort(
    (a, b) =>
      b.rankingPoints - a.rankingPoints ||
      b.ovr - a.ovr ||
      b.squadValue - a.squadValue ||
      a.name.localeCompare(b.name)
  );

  const continentCounters = { america: 0, europe: 0 };
  return entries.map((item, idx) => {
    const cont = item.continent || 'america';
    continentCounters[cont] = (continentCounters[cont] || 0) + 1;
    return {
      ...item,
      worldRank: idx + 1,
      continentRank: continentCounters[cont],
    };
  });
}

export function applyTransfersOverlayToCountryData(career, countryCode, rawCountryData) {
  if (!rawCountryData || !career?.transfers?.length) return rawCountryData;
  const data = structuredClone(rawCountryData);
  const allClubs = [...(data.tier1?.clubs || []), ...(data.tier2?.clubs || [])];
  if (allClubs.length === 0) return data;

  // Recorrer del más antiguo al más reciente para reflejar el último club de cada jugador
  const chronological = [...career.transfers].reverse();
  for (const tr of chronological) {
    if (tr.seasonYear !== career.seasonYear && tr.type === 'loan_in') continue;

    if (tr.fromCountryCode === countryCode && tr.fromClubId) {
      const seller = allClubs.find(
        (c) => c.id === tr.fromClubId || c.name === tr.fromClubName
      );
      if (seller && seller.players.length > 12) {
        const idx = seller.players.findIndex((p) => p.name === tr.playerName);
        if (idx !== -1) {
          const [removed] = seller.players.splice(idx, 1);
          if (tr.toCountryCode === countryCode && tr.toClubId) {
            const buyer = allClubs.find(
              (c) => c.id === tr.toClubId || c.name === tr.toClubName
            );
            if (buyer && !buyer.players.some((p) => p.name === removed.name)) {
              buyer.players.push({
                ...removed,
                id: `${buyer.id}-ov-${tr.id}`,
              });
            }
          }
        }
      }
    }
  }
  return data;
}
