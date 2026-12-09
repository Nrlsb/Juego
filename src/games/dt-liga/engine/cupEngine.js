import { autoPickLineup, calculateClubRatings, clamp } from './squadBuilder.js';
import { simulateInstantMatch } from './matchEngine.js';
import { recordFinanceEntry, updateBoardConfidenceAfterMatch } from './careerExtrasEngine.js';

export const NATIONAL_CUP_NAMES = {
  arg: 'Copa Argentina',
  bra: 'Copa do Brasil',
  mex: 'Copa MX',
  col: 'Copa Colombia',
  chi: 'Copa Chile',
  usa: 'U.S. Open Cup',
  eng: 'FA Cup',
  esp: 'Copa del Rey',
  ita: 'Coppa Italia',
  ger: 'DFB-Pokal',
  fra: 'Coupe de France',
  por: 'Taça de Portugal',
  ned: 'KNVB Beker',
  sco: 'Scottish Cup',
};

const SOUTH_AMERICA_CODES = new Set(['arg', 'bra', 'col', 'chi', 'uru', 'ecu', 'par', 'per']);

export function getContinentalCupMeta(countryCode, continent) {
  if (continent === 'europe') {
    return {
      main: 'UEFA Champions League',
      secondary: 'UEFA Europa League',
    };
  }
  if (SOUTH_AMERICA_CODES.has(countryCode)) {
    return {
      main: 'Copa Libertadores',
      secondary: 'Copa Sudamericana',
    };
  }
  return {
    main: 'CONCACAF Champions Cup',
    secondary: 'Leagues Cup',
  };
}

function compactExternalClub(club) {
  const topPlayers = [...(club.players || [])]
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 18);

  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    logo: club.logo || null,
    colors: club.colors,
    stadium: club.stadium,
    budget: club.budget,
    prestige: club.prestige,
    baseOvr: club.baseOvr,
    countryCode: club.countryCode,
    players: topPlayers,
    tactics: club.tactics || { formation: '4-3-3', mentality: 'balanced', pressing: 'medium' },
    lineup: autoPickLineup(topPlayers, club.tactics?.formation || '4-3-3'),
    ratings: club.ratings,
  };
}

function computeTriggerRounds(totalLeagueRounds, offset = 0) {
  const total = Math.max(8, totalLeagueRounds || 16);
  const base = [
    Math.max(2, Math.round(total * 0.2)),
    Math.max(4, Math.round(total * 0.42)),
    Math.max(6, Math.round(total * 0.65)),
    Math.max(7, Math.round(total * 0.85)),
  ];
  return base.map((r, idx) => clamp(r + offset, idx + 1, total));
}

function buildBracketMatches(clubIds, roundPrefix) {
  const pairs = [];
  const half = Math.floor(clubIds.length / 2);
  for (let i = 0; i < half; i += 1) {
    const homeId = clubIds[i];
    const awayId = clubIds[clubIds.length - 1 - i];
    pairs.push({
      id: `${roundPrefix}-m${i + 1}`,
      homeId,
      awayId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
    });
  }
  return pairs;
}

function getCupMatchWinnerId(match) {
  if (!match || !match.played) return null;
  if (match.homeGoals > match.awayGoals) return match.homeId;
  if (match.awayGoals > match.homeGoals) return match.awayId;
  if (match.penalties) {
    return match.penalties.home > match.penalties.away ? match.homeId : match.awayId;
  }
  return match.homeId;
}

function makeCupObject({
  key,
  name,
  scope,
  participantIds,
  externalClubs = [],
  triggerRounds,
  prizeRound = 1.5,
  prizeChampion = 8,
}) {
  return {
    key,
    name,
    scope,
    stageIndex: 0,
    stageNames: ['Octavos de Final', 'Cuartos de Final', 'Semifinales', 'Final'],
    triggerRounds,
    rounds: [buildBracketMatches(participantIds, `${key}-s0`), [], [], []],
    externalClubs,
    championId: null,
    championName: null,
    finished: false,
    prizeRound,
    prizeChampion,
  };
}

function pickContinentalField({
  localClubs,
  externalByCountry,
  startIdx,
  countLocal,
  targetTotal = 16,
}) {
  const locals = localClubs.slice(startIdx, startIdx + countLocal);
  const localIds = locals.map((c) => c.id);
  const externals = [];

  // Repartir cupos en rondas entre los demás países del continente
  let tierOffset = startIdx;
  const maxLoops = 6;
  for (let loop = 0; loop < maxLoops && localIds.length + externals.length < targetTotal; loop += 1) {
    for (const countryList of externalByCountry) {
      if (localIds.length + externals.length >= targetTotal) break;
      const candidate = countryList[tierOffset + loop];
      if (candidate && !externals.some((e) => e.id === candidate.id)) {
        externals.push(compactExternalClub(candidate));
      }
    }
    tierOffset = startIdx;
  }

  // Fallback si hubiera pocos países en ese continente
  if (localIds.length + externals.length < targetTotal) {
    for (const c of localClubs) {
      if (localIds.length + externals.length >= targetTotal) break;
      if (!localIds.includes(c.id)) localIds.push(c.id);
    }
  }

  const allIds = [...localIds, ...externals.map((e) => e.id)].slice(0, targetTotal);
  return { participantIds: allIds, externalClubs: externals };
}

export function createSeasonCups({ career, continentClubsPool = [], prevT1Ranking = null }) {
  const totalLeagueRounds =
    (career.userTier === 1 ? career.tier1.fixtures.length : career.tier2.fixtures.length) || 18;

  // 1. Copa Nacional: mezcla 1ª y 2ª asegurando que esté el club del usuario
  const t1Sorted = [...career.tier1.clubs].sort((a, b) => b.baseOvr - a.baseOvr);
  const t2Sorted = [...career.tier2.clubs].sort((a, b) => b.baseOvr - a.baseOvr);
  const nationalIds = [];
  if (career.userClubId) nationalIds.push(career.userClubId);

  const mix = [];
  const maxLen = Math.max(t1Sorted.length, t2Sorted.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (t1Sorted[i]) mix.push(t1Sorted[i].id);
    if (t2Sorted[i]) mix.push(t2Sorted[i].id);
  }
  for (const id of mix) {
    if (nationalIds.length >= 16) break;
    if (!nationalIds.includes(id)) nationalIds.push(id);
  }

  const national = makeCupObject({
    key: 'national',
    name: NATIONAL_CUP_NAMES[career.countryCode] || `Copa ${career.countryName}`,
    scope: 'national',
    participantIds: nationalIds,
    externalClubs: [],
    triggerRounds: computeTriggerRounds(totalLeagueRounds, 0),
    prizeRound: career.userTier === 1 ? 1.2 : 0.7,
    prizeChampion: career.userTier === 1 ? 7 : 4.5,
  });

  // 2. Copas Continentales: orden de clubes locales según tabla anterior o baseOvr
  const orderedLocalT1 = prevT1Ranking?.length
    ? prevT1Ranking
        .map((id) => career.tier1.clubs.find((c) => c.id === id))
        .filter(Boolean)
    : t1Sorted;
  for (const c of t1Sorted) {
    if (!orderedLocalT1.some((x) => x.id === c.id)) orderedLocalT1.push(c);
  }

  // Agrupar clubes externos por país
  const byCountryMap = new Map();
  for (const club of continentClubsPool) {
    if (!byCountryMap.has(club.countryCode)) byCountryMap.set(club.countryCode, []);
    byCountryMap.get(club.countryCode).push(club);
  }
  const externalByCountry = Array.from(byCountryMap.values()).map((list) =>
    [...list].sort((a, b) => b.baseOvr - a.baseOvr)
  );

  const contNames = getContinentalCupMeta(career.countryCode, career.continent);

  const mainField = pickContinentalField({
    localClubs: orderedLocalT1,
    externalByCountry,
    startIdx: 0,
    countLocal: 4,
    targetTotal: 16,
  });

  const secondaryField = pickContinentalField({
    localClubs: orderedLocalT1,
    externalByCountry,
    startIdx: 4,
    countLocal: 4,
    targetTotal: 16,
  });

  const continentalMain = makeCupObject({
    key: 'continentalMain',
    name: contNames.main,
    scope: 'continental_main',
    participantIds: mainField.participantIds,
    externalClubs: mainField.externalClubs,
    triggerRounds: computeTriggerRounds(totalLeagueRounds, 1),
    prizeRound: 2.5,
    prizeChampion: 16,
  });

  const continentalSecondary = makeCupObject({
    key: 'continentalSecondary',
    name: contNames.secondary,
    scope: 'continental_secondary',
    participantIds: secondaryField.participantIds,
    externalClubs: secondaryField.externalClubs,
    triggerRounds: computeTriggerRounds(totalLeagueRounds, 1),
    prizeRound: 1.4,
    prizeChampion: 9.5,
  });

  return {
    national,
    continentalMain,
    continentalSecondary,
  };
}

export function getCupClubById(career, cup, clubId) {
  return (
    career.tier1.clubs.find((c) => c.id === clubId) ||
    career.tier2.clubs.find((c) => c.id === clubId) ||
    cup?.externalClubs?.find((c) => c.id === clubId) ||
    null
  );
}

export function getPendingUserCupMatch(career) {
  if (!career?.cups) return null;
  for (const cupKey of ['national', 'continentalMain', 'continentalSecondary']) {
    const cup = career.cups[cupKey];
    if (!cup || cup.finished) continue;
    const dueRound = cup.triggerRounds?.[cup.stageIndex] ?? 999;
    if (career.currentRound < dueRound) continue;
    const matches = cup.rounds?.[cup.stageIndex] || [];
    const match = matches.find(
      (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
    );
    if (match) {
      return {
        cupKey,
        cup,
        match,
        homeClub: getCupClubById(career, cup, match.homeId),
        awayClub: getCupClubById(career, cup, match.awayId),
        stageLabel: cup.stageNames[cup.stageIndex] || 'Eliminatoria',
      };
    }
  }
  return null;
}

function applyCupFatigueToClub(club, sideTeam, goalsFor, goalsAgainst) {
  if (!club) return;
  const participants = new Map();
  for (const p of [...(sideTeam.starters || []), ...(sideTeam.subbedOut || [])]) {
    participants.set(p.id, p);
  }
  const won = goalsFor > goalsAgainst;
  const drew = goalsFor === goalsAgainst;
  for (const player of club.players) {
    const played = participants.get(player.id);
    if (played) {
      player.stamina = clamp(Math.round(played.matchStamina + 10), 32, 100);
      player.seasonStats.apps += 1;
      player.seasonStats.goals += played.goals || 0;
      player.seasonStats.assists += played.assists || 0;
      player.seasonStats.yellow += played.matchYellow || 0;
      if (played.sentOff) {
        player.seasonStats.red += 1;
        player.suspendedRounds = Math.max(player.suspendedRounds, 1);
      }
      if (played.injured) {
        player.injuredRounds = Math.max(player.injuredRounds, 1);
      }
      if (player.pos === 'GK' && goalsAgainst === 0) {
        player.seasonStats.cleanSheets += 1;
      }
      const matchRating = clamp(
        typeof played.liveRating === 'number'
          ? played.liveRating + (won ? 0.3 : drew ? 0 : -0.3)
          : 6.4 + (won ? 0.5 : -0.3) + (played.goals || 0) * 0.9,
        4.5,
        10
      );
      player.seasonStats.ratingSum =
        Math.round((player.seasonStats.ratingSum + matchRating) * 10) / 10;
    } else {
      player.stamina = clamp(player.stamina + 20, 40, 100);
    }
    player.morale = clamp(player.morale + (won ? 3 : -2), 30, 100);
  }
  club.lineup = autoPickLineup(club.players, club.tactics.formation);
  club.ratings = calculateClubRatings(club);
}

export function playOrSimCupRound(career, cupKey, overrideLiveMatch = null) {
  const cup = career.cups?.[cupKey];
  if (!cup || cup.finished) return false;

  const idx = cup.stageIndex;
  const matches = cup.rounds[idx];
  if (!matches || matches.length === 0) return false;

  const userLocalClub =
    career.tier1.clubs.find((c) => c.id === career.userClubId) ||
    career.tier2.clubs.find((c) => c.id === career.userClubId);

  let userPlayedInRound = false;
  let userWonInRound = false;

  for (const m of matches) {
    if (m.played) continue;
    const isOverride = overrideLiveMatch && overrideLiveMatch.fixtureId === m.id;
    let simResult = overrideLiveMatch;

    if (!isOverride) {
      const home = getCupClubById(career, cup, m.homeId);
      const away = getCupClubById(career, cup, m.awayId);
      if (!home || !away) continue;
      simResult = simulateInstantMatch(m, home, away, { isKnockout: true });
    }

    m.played = true;
    m.homeGoals = simResult.homeGoals;
    m.awayGoals = simResult.awayGoals;
    m.penalties = simResult.penalties || null;

    // Actualizar físico/stats solo en clubes locales para mantener desgaste realista
    if (m.homeId === career.userClubId && userLocalClub) {
      applyCupFatigueToClub(userLocalClub, simResult.home, simResult.homeGoals, simResult.awayGoals);
      userPlayedInRound = true;
      userWonInRound = getCupMatchWinnerId(m) === career.userClubId;
    } else if (m.awayId === career.userClubId && userLocalClub) {
      applyCupFatigueToClub(userLocalClub, simResult.away, simResult.awayGoals, simResult.homeGoals);
      userPlayedInRound = true;
      userWonInRound = getCupMatchWinnerId(m) === career.userClubId;
    }
  }

  const winners = matches.map(getCupMatchWinnerId).filter(Boolean);
  const userAdvanced = winners.includes(career.userClubId);

  if (userPlayedInRound && userLocalClub) {
    const cupGateByStage = [0.5, 0.7, 0.9, 1.3];
    const gate = cupGateByStage[idx] || 0.5;
    userLocalClub.budget = Math.round((userLocalClub.budget + gate) * 10) / 10;
    recordFinanceEntry(career, `Taquilla ${cup.name} (${cup.stageNames[idx]})`, gate);
  }

  if (idx >= 3 || winners.length <= 1) {
    const champId = winners[0];
    const champClub = getCupClubById(career, cup, champId);
    cup.championId = champId;
    cup.championName = champClub?.name || champId;
    cup.finished = true;

    if (champId === career.userClubId && userLocalClub) {
      userLocalClub.budget = Math.round((userLocalClub.budget + cup.prizeChampion) * 10) / 10;
      recordFinanceEntry(career, `Premio Campeón ${cup.name}`, cup.prizeChampion);
      if (!career.trophies) {
        career.trophies = { league: 0, tier2: 0, nationalCup: 0, continentalMain: 0, continentalSecondary: 0 };
      }
      if (cupKey === 'national') career.trophies.nationalCup += 1;
      else if (cupKey === 'continentalMain') career.trophies.continentalMain += 1;
      else if (cupKey === 'continentalSecondary') career.trophies.continentalSecondary += 1;
    }
    if (userPlayedInRound) {
      updateBoardConfidenceAfterMatch(career, {
        won: userWonInRound,
        isCup: true,
        cupWon: champId === career.userClubId,
      });
    }

    career.news.unshift(
      `¡${cup.championName} se consagró campeón de la ${cup.name}!`
    );
    career.news = career.news.slice(0, 30);
    return true;
  }

  if (userPlayedInRound) {
    updateBoardConfidenceAfterMatch(career, {
      won: userWonInRound,
      isCup: true,
      cupWon: false,
    });
  }

  if (userAdvanced && userLocalClub) {
    userLocalClub.budget = Math.round((userLocalClub.budget + cup.prizeRound) * 10) / 10;
    recordFinanceEntry(career, `Premio pase ${cup.name}`, cup.prizeRound);
    career.news.unshift(
      `${userLocalClub.name} avanzó a ${cup.stageNames[idx + 1]} de la ${cup.name} (+€${cup.prizeRound}M).`
    );
    career.news = career.news.slice(0, 30);
  }

  cup.stageIndex = idx + 1;
  const nextMatches = [];
  for (let i = 0; i < winners.length; i += 2) {
    if (winners[i] && winners[i + 1]) {
      nextMatches.push({
        id: `${cup.key}-s${cup.stageIndex}-m${i / 2 + 1}`,
        homeId: winners[i],
        awayId: winners[i + 1],
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      });
    }
  }
  cup.rounds[cup.stageIndex] = nextMatches;
  return true;
}

export function simulateDueCupRounds(career) {
  if (!career?.cups) return;
  for (const cupKey of ['national', 'continentalMain', 'continentalSecondary']) {
    const cup = career.cups[cupKey];
    if (!cup || cup.finished) continue;

    while (!cup.finished) {
      const dueRound = cup.triggerRounds?.[cup.stageIndex] ?? 999;
      if (career.currentRound < dueRound) break;
      const matches = cup.rounds?.[cup.stageIndex] || [];
      const involvesUser = matches.some(
        (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
      );
      if (involvesUser) break;
      playOrSimCupRound(career, cupKey, null);
    }
  }
}

export function finishRemainingCups(career) {
  if (!career?.cups) return;
  for (const cupKey of ['national', 'continentalMain', 'continentalSecondary']) {
    const cup = career.cups[cupKey];
    if (!cup || cup.finished) continue;
    let guard = 0;
    while (!cup.finished && guard < 6) {
      guard += 1;
      const matches = cup.rounds?.[cup.stageIndex] || [];
      const involvesUser = matches.some(
        (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
      );
      if (involvesUser) break;
      playOrSimCupRound(career, cupKey, null);
    }
  }
}
