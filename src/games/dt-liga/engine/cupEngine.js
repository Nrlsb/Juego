import {
  autoPickLineup,
  calculateClubRatings,
  clamp,
  createSeededRng,
  generateYouthOrFillPlayer,
} from './squadBuilder.js';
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

export const CONMEBOL_CODES = ['arg', 'bra', 'col', 'chi'];
export const UEFA_CODES = ['eng', 'esp', 'ita', 'ger', 'fra', 'ned', 'sco'];
export const CONCACAF_CODES = ['mex', 'usa'];

export const COUNTRY_FLAGS_MAP = {
  arg: '🇦🇷',
  bra: '🇧🇷',
  col: '🇨🇴',
  chi: '🇨🇱',
  mex: '🇲🇽',
  usa: '🇺🇸',
  eng: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  esp: '🇪🇸',
  ita: '🇮🇹',
  ger: '🇩🇪',
  fra: '🇫🇷',
  ned: '🇳🇱',
  sco: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
};

export const REGION_META = {
  conmebol: { id: 'conmebol', label: 'Sudamérica (CONMEBOL)', shortLabel: 'CONMEBOL' },
  uefa: { id: 'uefa', label: 'Europa (UEFA)', shortLabel: 'UEFA' },
  concacaf: { id: 'concacaf', label: 'Norteamérica (CONCACAF)', shortLabel: 'CONCACAF' },
};

const REGION_QUOTAS = {
  conmebol: {
    main: { arg: 9, bra: 9, col: 7, chi: 7 },
    secondary: { arg: 9, bra: 8, col: 8, chi: 7 },
  },
  uefa: {
    main: { eng: 6, esp: 6, ita: 6, ger: 6, fra: 5, ned: 4, sco: 3 },
    secondary: { eng: 6, esp: 6, ita: 6, ger: 5, fra: 5, ned: 5, sco: 3 },
    tertiary: { eng: 5, esp: 5, ita: 5, ger: 5, fra: 5, ned: 6, sco: 5 },
  },
  concacaf: {
    main: { mex: 12, usa: 20 },
    secondary: { mex: 14, usa: 18 },
  },
};

export function getCountryRegion(countryCode, continent) {
  if (CONMEBOL_CODES.includes(countryCode)) return 'conmebol';
  if (UEFA_CODES.includes(countryCode) || continent === 'europe') return 'uefa';
  if (CONCACAF_CODES.includes(countryCode)) return 'concacaf';
  return 'conmebol';
}

export function getContinentalCupMeta(countryCode, continent) {
  const region = getCountryRegion(countryCode, continent);
  if (region === 'uefa') {
    return {
      region: 'uefa',
      main: 'UEFA Champions League',
      secondary: 'UEFA Europa League',
      tertiary: 'UEFA Conference League',
    };
  }
  if (region === 'conmebol') {
    return {
      region: 'conmebol',
      main: 'Copa Libertadores',
      secondary: 'Copa Sudamericana',
      tertiary: null,
    };
  }
  return {
    region: 'concacaf',
    main: 'CONCACAF Champions Cup',
    secondary: 'Leagues Cup',
    tertiary: null,
  };
}

function toRegistryEntry(club, countryCode, countryFlag) {
  const cc = club.countryCode || countryCode || '';
  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName || club.name?.slice(0, 3).toUpperCase() || 'CLB',
    logo: club.logo || null,
    colors: club.colors || ['#183A30', '#E3A524'],
    stadium: club.stadium || 'Estadio Principal',
    countryCode: cc,
    countryFlag: club.countryFlag || countryFlag || COUNTRY_FLAGS_MAP[cc] || '',
    ovr: club.ratings?.overall || club.ovr || club.baseOvr || 72,
    baseOvr: club.baseOvr || club.ovr || 72,
    prestige: club.prestige || club.baseOvr || 72,
  };
}

function compactExternalClub(club, countryCode, countryFlag) {
  const topPlayers = [...(club.players || [])]
    .sort((a, b) => (b.ovr || 70) - (a.ovr || 70))
    .slice(0, 16)
    .map((p) => ({
      id: p.id,
      name: p.name,
      pos: p.pos,
      role: p.role || p.pos,
      age: p.age,
      ovr: p.ovr,
      pot: p.pot,
      stats: p.stats,
      stamina: 96,
      morale: 82,
      yellowCards: 0,
      suspendedRounds: 0,
      injuredRounds: 0,
      seasonStats: {
        apps: 0,
        goals: 0,
        assists: 0,
        yellow: 0,
        red: 0,
        cleanSheets: 0,
        ratingSum: 0,
      },
    }));

  const cc = club.countryCode || countryCode || '';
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
    countryCode: cc,
    countryFlag: club.countryFlag || countryFlag || COUNTRY_FLAGS_MAP[cc] || '',
    players: topPlayers,
    tactics: club.tactics || { formation: '4-3-3', mentality: 'balanced', pressing: 'medium' },
    lineup: autoPickLineup(topPlayers, club.tactics?.formation || '4-3-3'),
    ratings: club.ratings,
  };
}

function ensureClubPlayableForLive(club) {
  if (!club) return null;
  if (Array.isArray(club.players) && club.players.length >= 11) return club;
  const positions = [
    'GK', 'GK',
    'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
    'MID', 'MID', 'MID', 'MID', 'MID',
    'FWD', 'FWD', 'FWD', 'FWD',
  ];
  const base = club.baseOvr || club.ovr || 72;
  const players = positions.map((pos, idx) =>
    generateYouthOrFillPlayer({
      countryCode: club.countryCode || 'arg',
      clubId: club.id,
      pos,
      targetOvr: base,
      idx: idx + 1,
      isYouth: false,
    })
  );
  const full = {
    ...club,
    players,
    tactics: club.tactics || { formation: '4-3-3', mentality: 'balanced', pressing: 'medium' },
    lineup: autoPickLineup(players, '4-3-3'),
  };
  full.ratings = calculateClubRatings(full);
  return full;
}

function computeScheduleTriggers(totalLeagueRounds, count, startRatio, endRatio) {
  const total = Math.max(10, totalLeagueRounds || 18);
  if (count <= 0) return [];
  if (count === 1) {
    return [clamp(Math.round(total * endRatio), 1, total)];
  }
  const triggers = [];
  for (let i = 0; i < count; i += 1) {
    const ratio = startRatio + ((endRatio - startRatio) * i) / (count - 1);
    const minVal = i === 0 ? 1 : triggers[i - 1] + 1;
    const val = Math.round(total * ratio);
    triggers.push(clamp(Math.max(minVal, val), 1, total));
  }
  // Si el tope comprimió las últimas fechas contra total, reajustar hacia atrás si hace falta
  for (let i = triggers.length - 2; i >= 0; i -= 1) {
    if (triggers[i] >= triggers[i + 1]) {
      triggers[i] = Math.max(1, triggers[i + 1] - 1);
    }
  }
  return triggers;
}

function computeTriggerRoundsLegacy(totalLeagueRounds, offset = 0) {
  const total = Math.max(8, totalLeagueRounds || 16);
  const base = [
    Math.max(2, Math.round(total * 0.2)),
    Math.max(4, Math.round(total * 0.42)),
    Math.max(6, Math.round(total * 0.65)),
    Math.max(7, Math.round(total * 0.85)),
  ];
  return base.map((r, idx) => clamp(r + offset, idx + 1, total));
}

function shuffleWithRng(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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

export function getTieWinnerId(tie) {
  if (!tie) return null;
  if (tie.winnerId) return tie.winnerId;
  if (!tie.leg2) {
    return tie.leg1?.played ? getCupMatchWinnerId(tie.leg1) : null;
  }
  if (!tie.leg1?.played || !tie.leg2?.played) return null;
  const goalsA = (tie.leg1.awayGoals || 0) + (tie.leg2.homeGoals || 0);
  const goalsB = (tie.leg1.homeGoals || 0) + (tie.leg2.awayGoals || 0);
  if (goalsA > goalsB) return tie.teamAId;
  if (goalsB > goalsA) return tie.teamBId;
  if (tie.leg2.penalties) {
    return tie.leg2.penalties.home > tie.leg2.penalties.away ? tie.teamAId : tie.teamBId;
  }
  return tie.teamAId;
}

function createKnockoutTie(id, teamAId, teamBId, twoLegged) {
  if (!twoLegged) {
    return {
      id,
      teamAId,
      teamBId,
      leg1: {
        id: `${id}-u`,
        homeId: teamAId,
        awayId: teamBId,
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      },
      leg2: null,
      winnerId: null,
    };
  }
  return {
    id,
    teamAId,
    teamBId,
    leg1: {
      id: `${id}-l1`,
      homeId: teamBId,
      awayId: teamAId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
    },
    leg2: {
      id: `${id}-l2`,
      homeId: teamAId,
      awayId: teamBId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
    },
    winnerId: null,
  };
}

function buildGroupPhase({
  cupKey,
  clubIds,
  clubRegistry,
  triggerRounds,
  doubleLeg = true,
  seed = 'groups',
}) {
  const rng = createSeededRng(seed);
  const sorted = [...clubIds].sort((a, b) => {
    const ca = clubRegistry[a];
    const cb = clubRegistry[b];
    return (cb?.ovr || 70) + (cb?.prestige || 70) * 0.4 - ((ca?.ovr || 70) + (ca?.prestige || 70) * 0.4);
  });

  const groupCount = 8;
  const pots = [
    shuffleWithRng(sorted.slice(0, 8), rng),
    shuffleWithRng(sorted.slice(8, 16), rng),
    shuffleWithRng(sorted.slice(16, 24), rng),
    shuffleWithRng(sorted.slice(24, 32), rng),
  ];

  const groupsClubs = Array.from({ length: groupCount }, () => []);
  for (let pIdx = 0; pIdx < 4; pIdx += 1) {
    const pot = [...pots[pIdx]];
    for (let gIdx = 0; gIdx < groupCount; gIdx += 1) {
      if (pot.length === 0) break;
      const existingCountries = new Set(
        groupsClubs[gIdx].map((id) => clubRegistry[id]?.countryCode).filter(Boolean)
      );
      let pickIdx = pot.findIndex((id) => !existingCountries.has(clubRegistry[id]?.countryCode));
      if (pickIdx === -1) pickIdx = 0;
      groupsClubs[gIdx].push(pot.splice(pickIdx, 1)[0]);
    }
  }

  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const groups = groupsClubs.map((cIds, gIdx) => {
    const letter = letters[gIdx];
    const [t0, t1, t2, t3] = cIds;
    const firstLeg = [
      [
        [t0, t1],
        [t2, t3],
      ],
      [
        [t0, t2],
        [t3, t1],
      ],
      [
        [t3, t0],
        [t1, t2],
      ],
    ].filter((pairs) => pairs.every(([h, a]) => h && a));

    const allRounds = doubleLeg
      ? [
          ...firstLeg,
          ...firstLeg.map((pairs) => pairs.map(([h, a]) => [a, h])),
        ]
      : firstLeg;

    const matchdays = allRounds.map((pairs, rIdx) =>
      pairs.map(([homeId, awayId], mIdx) => ({
        id: `${cupKey}-g${letter}-md${rIdx + 1}-m${mIdx + 1}`,
        homeId,
        awayId,
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      }))
    );

    return {
      id: letter,
      name: `Grupo ${letter}`,
      clubIds: cIds.filter(Boolean),
      matchdays,
    };
  });

  const totalMatchdays = doubleLeg ? 6 : 3;
  return {
    groups,
    totalMatchdays,
    playedMatchdays: 0,
    triggerRounds: triggerRounds.slice(0, totalMatchdays),
    finished: false,
    doubleLeg,
  };
}

function buildLeaguePhase({
  cupKey,
  clubIds,
  clubRegistry,
  triggerRounds,
  totalMatchdays = 8,
  seed = 'uefa-league',
}) {
  const rng = createSeededRng(seed);
  const sorted = [...clubIds].sort((a, b) => {
    const ca = clubRegistry[a];
    const cb = clubRegistry[b];
    return (cb?.ovr || 70) + (cb?.prestige || 70) * 0.4 - ((ca?.ovr || 70) + (ca?.prestige || 70) * 0.4);
  });

  let rawRounds = [];
  if (sorted.length >= 36) {
    const selected = sorted.slice(0, 36);
    const P0 = shuffleWithRng(selected.slice(0, 9), rng);
    const P1 = shuffleWithRng(selected.slice(9, 18), rng);
    const P2 = shuffleWithRng(selected.slice(18, 27), rng);
    const P3 = shuffleWithRng(selected.slice(27, 36), rng);

    const r1 = [];
    const r2 = [];
    const r3 = [];
    const r4 = [];
    const r5 = [];
    const r6 = [];
    for (let k = 0; k < 9; k += 1) {
      r1.push([P0[k], P1[k]], [P2[k], P3[k]]);
      r2.push([P1[(k + 1) % 9], P0[k]], [P3[(k + 1) % 9], P2[k]]);
      r3.push([P0[k], P2[k]], [P1[k], P3[k]]);
      r4.push([P2[(k + 1) % 9], P0[k]], [P3[(k + 1) % 9], P1[k]]);
      r5.push([P0[k], P3[k]], [P2[k], P1[k]]);
      r6.push([P3[(k + 1) % 9], P0[k]], [P1[(k + 1) % 9], P2[k]]);
    }

    if (totalMatchdays <= 6) {
      rawRounds = shuffleWithRng([r1, r2, r3, r4, r5, r6], rng);
    } else {
      const r7 = [
        [P0[1], P0[2]],
        [P0[3], P0[4]],
        [P0[5], P0[6]],
        [P0[7], P0[8]],
        [P1[0], P1[1]],
        [P1[2], P1[3]],
        [P1[5], P1[6]],
        [P1[7], P1[8]],
        [P0[0], P1[4]],
        [P2[1], P2[2]],
        [P2[3], P2[4]],
        [P2[5], P2[6]],
        [P2[7], P2[8]],
        [P3[0], P3[1]],
        [P3[2], P3[3]],
        [P3[5], P3[6]],
        [P3[7], P3[8]],
        [P2[0], P3[4]],
      ];
      const r8 = [
        [P0[2], P0[3]],
        [P0[4], P0[5]],
        [P0[6], P0[7]],
        [P0[8], P0[1]],
        [P1[1], P1[2]],
        [P1[3], P1[5]],
        [P1[4], P1[7]],
        [P1[8], P1[0]],
        [P1[6], P0[0]],
        [P2[2], P2[3]],
        [P2[4], P2[5]],
        [P2[6], P2[7]],
        [P2[8], P2[1]],
        [P3[1], P3[2]],
        [P3[3], P3[5]],
        [P3[4], P3[7]],
        [P3[8], P3[0]],
        [P3[6], P2[0]],
      ];
      rawRounds = shuffleWithRng([r1, r2, r3, r4, r5, r6, r7, r8], rng);
    }
  } else {
    // Fallback round robin si hubiera menos de 36 clubes
    const list = [...sorted];
    if (list.length % 2 === 1) list.push(null);
    const half = list.length / 2;
    const rot = list.slice(1);
    for (let r = 0; r < totalMatchdays; r += 1) {
      const line = [list[0], ...rot];
      const pairs = [];
      for (let i = 0; i < half; i += 1) {
        const a = line[i];
        const b = line[list.length - 1 - i];
        if (a && b) pairs.push((r + i) % 2 === 0 ? [a, b] : [b, a]);
      }
      rawRounds.push(pairs);
      rot.unshift(rot.pop());
    }
  }

  const matchdays = rawRounds.slice(0, totalMatchdays).map((pairs, rIdx) =>
    pairs.map(([homeId, awayId], mIdx) => ({
      id: `${cupKey}-lp-md${rIdx + 1}-m${mIdx + 1}`,
      homeId,
      awayId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
    }))
  );

  return {
    clubIds: sorted,
    matchdays,
    totalMatchdays: matchdays.length,
    playedMatchdays: 0,
    triggerRounds: triggerRounds.slice(0, matchdays.length),
    finished: false,
  };
}

function buildCountryClubsMap({ career, allCountriesData = [], continentClubsPool = [] }) {
  const map = new Map();

  // 1. País local desde career.tier1 (fuente de verdad)
  if (career?.countryCode && career?.tier1?.clubs) {
    map.set(career.countryCode, {
      code: career.countryCode,
      name: career.countryName,
      flag: career.countryFlag || COUNTRY_FLAGS_MAP[career.countryCode] || '',
      clubs: [...career.tier1.clubs],
      isLocal: true,
    });
  }

  // 2. allCountriesData
  for (const country of allCountriesData || []) {
    if (!country?.code || country.code === career?.countryCode || !country.tier1?.clubs?.length) {
      continue;
    }
    map.set(country.code, {
      code: country.code,
      name: country.name,
      flag: country.flag || COUNTRY_FLAGS_MAP[country.code] || '',
      clubs: [...country.tier1.clubs],
      isLocal: false,
    });
  }

  // 3. Fallback desde continentClubsPool
  for (const club of continentClubsPool || []) {
    const cc = club?.countryCode;
    if (!cc || cc === career?.countryCode) continue;
    if (!map.has(cc)) {
      map.set(cc, {
        code: cc,
        name: cc.toUpperCase(),
        flag: COUNTRY_FLAGS_MAP[cc] || '',
        clubs: [],
        isLocal: false,
      });
    }
    const entry = map.get(cc);
    if (!entry.clubs.some((c) => c.id === club.id)) {
      entry.clubs.push(club);
    }
  }

  // 4. Fallback desde career.world.leagues (útil para worldCups si no se pasó allCountriesData)
  for (const lg of Object.values(career?.world?.leagues || {})) {
    if (!lg?.countryCode || map.has(lg.countryCode)) continue;
    map.set(lg.countryCode, {
      code: lg.countryCode,
      name: lg.countryName,
      flag: lg.countryFlag || COUNTRY_FLAGS_MAP[lg.countryCode] || '',
      clubs: [...(lg.clubs || [])],
      isLocal: false,
    });
  }

  return map;
}

function getOrderedClubsForCountry({
  countryCode,
  countryEntry,
  prevT1Ranking,
  prevWorldRankings,
}) {
  if (!countryEntry?.clubs?.length) return [];
  const raw = [...countryEntry.clubs];
  const byOvr = [...raw].sort(
    (a, b) =>
      (b.ratings?.overall || b.ovr || b.baseOvr || 70) -
      (a.ratings?.overall || a.ovr || a.baseOvr || 70)
  );

  const rankingIds = countryEntry.isLocal
    ? prevT1Ranking
    : prevWorldRankings?.[countryCode];

  if (!Array.isArray(rankingIds) || rankingIds.length === 0) {
    return byOvr;
  }

  const ordered = [];
  const seen = new Set();
  for (const id of rankingIds) {
    const found = raw.find((c) => c.id === id);
    if (found && !seen.has(found.id)) {
      ordered.push(found);
      seen.add(found.id);
    }
  }
  for (const c of byOvr) {
    if (!seen.has(c.id)) {
      ordered.push(c);
      seen.add(c.id);
    }
  }
  return ordered;
}

function buildRegionCupParticipants({
  region,
  countryClubsMap,
  career,
  prevT1Ranking = null,
  prevWorldRankings = null,
  prevCupChampions = null,
  includeExternalPlayers = false,
}) {
  const regionCodes =
    region === 'uefa'
      ? UEFA_CODES
      : region === 'concacaf'
      ? CONCACAF_CODES
      : CONMEBOL_CODES;

  const orderedByCountry = new Map();
  for (const code of regionCodes) {
    const entry = countryClubsMap.get(code);
    if (entry) {
      orderedByCountry.set(
        code,
        getOrderedClubsForCountry({
          countryCode: code,
          countryEntry: entry,
          prevT1Ranking,
          prevWorldRankings,
        })
      );
    }
  }

  const quotas = REGION_QUOTAS[region];
  const usedIds = new Set();

  const pickByQuota = (quotaMap, allowReuse = false, forceUserClubIntoCup = false) => {
    const picked = [];
    for (const [code, count] of Object.entries(quotaMap || {})) {
      const list = orderedByCountry.get(code) || [];
      let added = 0;
      for (const club of list) {
        if (added >= count) break;
        if (!allowReuse && usedIds.has(club.id)) continue;
        picked.push({ club, countryCode: code });
        if (!allowReuse) usedIds.add(club.id);
        added += 1;
      }
    }

    // Backfill si faltara algún cupo con clubes del resto de la región
    const targetTotal = Object.values(quotaMap || {}).reduce((a, b) => a + b, 0);
    if (picked.length < targetTotal) {
      const allRegionClubs = [];
      for (const code of regionCodes) {
        for (const club of orderedByCountry.get(code) || []) {
          allRegionClubs.push({ club, countryCode: code });
        }
      }
      for (const item of allRegionClubs) {
        if (picked.length >= targetTotal) break;
        if (picked.some((p) => p.club.id === item.club.id)) continue;
        if (!allowReuse && usedIds.has(item.club.id)) continue;
        picked.push(item);
        if (!allowReuse) usedIds.add(item.club.id);
      }
    }

    // Si el usuario ganó un título que da boleto directo, garantizar su lugar
    if (forceUserClubIntoCup && career?.userClubId && !picked.some((p) => p.club.id === career.userClubId)) {
      const localClub =
        career.tier1?.clubs?.find((c) => c.id === career.userClubId) ||
        career.tier2?.clubs?.find((c) => c.id === career.userClubId);
      if (localClub) {
        const replaceIdx = [...picked]
          .reverse()
          .findIndex((p) => p.countryCode === career.countryCode);
        const actualIdx = replaceIdx !== -1 ? picked.length - 1 - replaceIdx : picked.length - 1;
        if (actualIdx >= 0) {
          usedIds.delete(picked[actualIdx].club.id);
          picked[actualIdx] = { club: localClub, countryCode: career.countryCode };
          usedIds.add(localClub.id);
        }
      }
    }

    const clubIds = picked.map((p) => p.club.id);
    const clubRegistry = {};
    const externalClubs = [];

    for (const { club, countryCode } of picked) {
      const flag = countryClubsMap.get(countryCode)?.flag || COUNTRY_FLAGS_MAP[countryCode] || '';
      clubRegistry[club.id] = toRegistryEntry(club, countryCode, flag);
      if (includeExternalPlayers && countryCode !== career?.countryCode) {
        externalClubs.push(compactExternalClub(club, countryCode, flag));
      }
    }

    return { clubIds, clubRegistry, externalClubs };
  };

  const userInThisRegion = getCountryRegion(career?.countryCode, career?.continent) === region;
  const userWonMain = userInThisRegion && prevCupChampions?.continentalMain === career?.userClubId;
  const userWonSec = userInThisRegion && prevCupChampions?.continentalSecondary === career?.userClubId;
  const userWonTert = userInThisRegion && prevCupChampions?.continentalTertiary === career?.userClubId;
  const userWonNat = userInThisRegion && prevCupChampions?.national === career?.userClubId;

  const forceMain = Boolean(userWonMain || userWonSec || (region !== 'uefa' && userWonNat));
  const main = pickByQuota(quotas.main, false, forceMain);

  const allowReuseSec = region === 'concacaf';
  const forceSec = Boolean(
    !main.clubIds.includes(career?.userClubId) && (userWonTert || (region === 'uefa' && userWonNat))
  );
  const secondary = pickByQuota(quotas.secondary, allowReuseSec, forceSec);

  const tertiary = quotas.tertiary ? pickByQuota(quotas.tertiary, false, false) : null;

  return { main, secondary, tertiary };
}

function buildNationalCup({ career, totalLeagueRounds }) {
  const t1Sorted = [...(career.tier1?.clubs || [])].sort((a, b) => b.baseOvr - a.baseOvr);
  const t2Sorted = [...(career.tier2?.clubs || [])].sort((a, b) => b.baseOvr - a.baseOvr);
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

  const clubRegistry = {};
  for (const id of nationalIds) {
    const club =
      career.tier1?.clubs?.find((c) => c.id === id) ||
      career.tier2?.clubs?.find((c) => c.id === id);
    if (club) {
      clubRegistry[id] = toRegistryEntry(club, career.countryCode, career.countryFlag);
    }
  }

  const triggerRounds = computeTriggerRoundsLegacy(totalLeagueRounds, 0);
  const stageNames = ['Octavos de Final', 'Cuartos de Final', 'Semifinales', 'Final'];
  const stageKeys = ['r16', 'qf', 'sf', 'final'];
  const firstRoundTies = [];
  const half = Math.floor(nationalIds.length / 2);
  for (let i = 0; i < half; i += 1) {
    firstRoundTies.push(
      createKnockoutTie(`national-s0-m${i + 1}`, nationalIds[i], nationalIds[nationalIds.length - 1 - i], false)
    );
  }

  return {
    formatVersion: 2,
    format: 'knockout_single',
    key: 'national',
    region: getCountryRegion(career.countryCode, career.continent),
    name: NATIONAL_CUP_NAMES[career.countryCode] || `Copa ${career.countryName}`,
    scope: 'national',
    clubRegistry,
    externalClubs: [],
    groupPhase: null,
    leaguePhase: null,
    knockoutPhase: {
      active: true,
      currentStageIndex: 0,
      stages: stageNames.map((name, idx) => ({
        key: stageKeys[idx],
        name,
        twoLegged: false,
        skipExtraTime: false,
        triggerRounds: [triggerRounds[idx]],
        legIndex: 0,
        finished: false,
        ties: idx === 0 ? firstRoundTies : [],
      })),
    },
    championId: null,
    championName: null,
    finished: false,
    prizeRound: career.userTier === 1 ? 1.2 : 0.7,
    prizeChampion: career.userTier === 1 ? 7 : 4.5,
  };
}

function buildContinentalCupByRegion({
  cupKey,
  region,
  tierRole, // 'main' | 'secondary' | 'tertiary'
  name,
  scope,
  participants,
  totalLeagueRounds,
  seasonYear = 2026,
  prizeRound = 2.0,
  prizeChampion = 14,
}) {
  const { clubIds, clubRegistry, externalClubs } = participants;
  const seed = `${region}-${cupKey}-${seasonYear}`;

  if (region === 'conmebol') {
    const groupTriggers = computeScheduleTriggers(totalLeagueRounds, 6, 0.08, 0.42);
    const groupPhase = buildGroupPhase({
      cupKey,
      clubIds,
      clubRegistry,
      triggerRounds: groupTriggers,
      doubleLeg: true,
      seed,
    });

    if (tierRole === 'main') {
      // Copa Libertadores
      const koTriggers = computeScheduleTriggers(totalLeagueRounds, 7, 0.56, 0.96);
      return {
        formatVersion: 2,
        format: 'groups_knockout',
        key: cupKey,
        region,
        name,
        scope,
        clubRegistry,
        externalClubs,
        groupPhase,
        leaguePhase: null,
        thirdPlaceIds: [],
        knockoutPhase: {
          active: false,
          currentStageIndex: 0,
          stages: [
            {
              key: 'r16',
              name: 'Octavos de Final',
              twoLegged: true,
              skipExtraTime: true,
              triggerRounds: [koTriggers[0], koTriggers[1]],
              legIndex: 0,
              finished: false,
              ties: [],
            },
            {
              key: 'qf',
              name: 'Cuartos de Final',
              twoLegged: true,
              skipExtraTime: true,
              triggerRounds: [koTriggers[2], koTriggers[3]],
              legIndex: 0,
              finished: false,
              ties: [],
            },
            {
              key: 'sf',
              name: 'Semifinales',
              twoLegged: true,
              skipExtraTime: true,
              triggerRounds: [koTriggers[4], koTriggers[5]],
              legIndex: 0,
              finished: false,
              ties: [],
            },
            {
              key: 'final',
              name: 'Final',
              twoLegged: false,
              skipExtraTime: false,
              triggerRounds: [koTriggers[6]],
              legIndex: 0,
              finished: false,
              ties: [],
            },
          ],
        },
        championId: null,
        championName: null,
        finished: false,
        prizeRound,
        prizeChampion,
      };
    }

    // Copa Sudamericana
    const poTriggers = computeScheduleTriggers(totalLeagueRounds, 2, 0.47, 0.53);
    const koTriggers = computeScheduleTriggers(totalLeagueRounds, 7, 0.59, 0.96);
    return {
      formatVersion: 2,
      format: 'groups_knockout',
      key: cupKey,
      region,
      name,
      scope,
      clubRegistry,
      externalClubs,
      groupPhase,
      leaguePhase: null,
      groupWinnersIds: [],
      groupRunnersUpIds: [],
      knockoutPhase: {
        active: false,
        currentStageIndex: 0,
        stages: [
          {
            key: 'playoffs',
            name: 'Playoff de Octavos',
            twoLegged: true,
            skipExtraTime: true,
            triggerRounds: [poTriggers[0], poTriggers[1]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'r16',
            name: 'Octavos de Final',
            twoLegged: true,
            skipExtraTime: true,
            triggerRounds: [koTriggers[0], koTriggers[1]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'qf',
            name: 'Cuartos de Final',
            twoLegged: true,
            skipExtraTime: true,
            triggerRounds: [koTriggers[2], koTriggers[3]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'sf',
            name: 'Semifinales',
            twoLegged: true,
            skipExtraTime: true,
            triggerRounds: [koTriggers[4], koTriggers[5]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'final',
            name: 'Final',
            twoLegged: false,
            skipExtraTime: false,
            triggerRounds: [koTriggers[6]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
        ],
      },
      championId: null,
      championName: null,
      finished: false,
      prizeRound,
      prizeChampion,
    };
  }

  if (region === 'uefa') {
    const isConference = tierRole === 'tertiary';
    const matchdayCount = isConference ? 6 : 8;
    const lpTriggers = computeScheduleTriggers(
      totalLeagueRounds,
      matchdayCount,
      isConference ? 0.08 : 0.06,
      isConference ? 0.44 : 0.46
    );
    const leaguePhase = buildLeaguePhase({
      cupKey,
      clubIds,
      clubRegistry,
      triggerRounds: lpTriggers,
      totalMatchdays: matchdayCount,
      seed,
    });
    const poTriggers = computeScheduleTriggers(totalLeagueRounds, 2, 0.51, 0.56);
    const koTriggers = computeScheduleTriggers(totalLeagueRounds, 7, 0.62, 0.97);

    return {
      formatVersion: 2,
      format: 'league_phase_knockout',
      key: cupKey,
      region,
      name,
      scope,
      clubRegistry,
      externalClubs,
      groupPhase: null,
      leaguePhase,
      top8Ids: [],
      knockoutPhase: {
        active: false,
        currentStageIndex: 0,
        stages: [
          {
            key: 'playoffs',
            name: 'Playoffs 16avos',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [poTriggers[0], poTriggers[1]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'r16',
            name: 'Octavos de Final',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[0], koTriggers[1]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'qf',
            name: 'Cuartos de Final',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[2], koTriggers[3]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'sf',
            name: 'Semifinales',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[4], koTriggers[5]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'final',
            name: 'Final',
            twoLegged: false,
            skipExtraTime: false,
            triggerRounds: [koTriggers[6]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
        ],
      },
      championId: null,
      championName: null,
      finished: false,
      prizeRound,
      prizeChampion,
    };
  }

  // CONCACAF
  if (tierRole === 'main') {
    // CONCACAF Champions Cup: 32 clubes, 16avos -> Octavos -> Cuartos -> Semis (I/V) + Final única
    const koTriggers = computeScheduleTriggers(totalLeagueRounds, 9, 0.14, 0.95);
    const rng = createSeededRng(seed);
    const seeded = [...clubIds].sort((a, b) => (clubRegistry[b]?.ovr || 70) - (clubRegistry[a]?.ovr || 70));
    const topHalf = seeded.slice(0, 16);
    const botHalf = shuffleWithRng(seeded.slice(16, 32), rng);
    const r32Ties = [];
    for (let i = 0; i < Math.min(topHalf.length, botHalf.length); i += 1) {
      r32Ties.push(createKnockoutTie(`${cupKey}-r32-m${i + 1}`, topHalf[i], botHalf[i], true));
    }
    return {
      formatVersion: 2,
      format: 'knockout_two_leg',
      key: cupKey,
      region,
      name,
      scope,
      clubRegistry,
      externalClubs,
      groupPhase: null,
      leaguePhase: null,
      knockoutPhase: {
        active: true,
        currentStageIndex: 0,
        stages: [
          {
            key: 'r32',
            name: '16avos de Final',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[0], koTriggers[1]],
            legIndex: 0,
            finished: false,
            ties: r32Ties,
          },
          {
            key: 'r16',
            name: 'Octavos de Final',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[2], koTriggers[3]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'qf',
            name: 'Cuartos de Final',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[4], koTriggers[5]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'sf',
            name: 'Semifinales',
            twoLegged: true,
            skipExtraTime: false,
            triggerRounds: [koTriggers[6], koTriggers[7]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
          {
            key: 'final',
            name: 'Final',
            twoLegged: false,
            skipExtraTime: false,
            triggerRounds: [koTriggers[8]],
            legIndex: 0,
            finished: false,
            ties: [],
          },
        ],
      },
      championId: null,
      championName: null,
      finished: false,
      prizeRound,
      prizeChampion,
    };
  }

  // Leagues Cup: 32 clubes, 8 grupos de 4 a 1 rueda (3 fechas) + Octavos/Cuartos/Semis/Final a partido único
  const groupTriggers = computeScheduleTriggers(totalLeagueRounds, 3, 0.14, 0.36);
  const koTriggers = computeScheduleTriggers(totalLeagueRounds, 4, 0.48, 0.92);
  const groupPhase = buildGroupPhase({
    cupKey,
    clubIds,
    clubRegistry,
    triggerRounds: groupTriggers,
    doubleLeg: false,
    seed,
  });

  return {
    formatVersion: 2,
    format: 'groups_knockout',
    key: cupKey,
    region,
    name,
    scope,
    clubRegistry,
    externalClubs,
    groupPhase,
    leaguePhase: null,
    knockoutPhase: {
      active: false,
      currentStageIndex: 0,
      stages: [
        {
          key: 'r16',
          name: 'Octavos de Final',
          twoLegged: false,
          skipExtraTime: true,
          triggerRounds: [koTriggers[0]],
          legIndex: 0,
          finished: false,
          ties: [],
        },
        {
          key: 'qf',
          name: 'Cuartos de Final',
          twoLegged: false,
          skipExtraTime: true,
          triggerRounds: [koTriggers[1]],
          legIndex: 0,
          finished: false,
          ties: [],
        },
        {
          key: 'sf',
          name: 'Semifinales',
          twoLegged: false,
          skipExtraTime: true,
          triggerRounds: [koTriggers[2]],
          legIndex: 0,
          finished: false,
          ties: [],
        },
        {
          key: 'final',
          name: 'Final',
          twoLegged: false,
          skipExtraTime: false,
          triggerRounds: [koTriggers[3]],
          legIndex: 0,
          finished: false,
          ties: [],
        },
      ],
    },
    championId: null,
    championName: null,
    finished: false,
    prizeRound,
    prizeChampion,
  };
}

export function createSeasonCups({
  career,
  continentClubsPool = [],
  allCountriesData = [],
  prevT1Ranking = null,
  prevWorldRankings = null,
  prevCupChampions = null,
}) {
  const totalLeagueRounds =
    (career.userTier === 1 ? career.tier1?.fixtures?.length : career.tier2?.fixtures?.length) || 18;
  const userRegion = getCountryRegion(career.countryCode, career.continent);
  const countryClubsMap = buildCountryClubsMap({ career, allCountriesData, continentClubsPool });

  const national = buildNationalCup({ career, totalLeagueRounds });
  const contNames = getContinentalCupMeta(career.countryCode, career.continent);

  const regionParts = buildRegionCupParticipants({
    region: userRegion,
    countryClubsMap,
    career,
    prevT1Ranking,
    prevWorldRankings,
    prevCupChampions,
    includeExternalPlayers: true,
  });

  const continentalMain = buildContinentalCupByRegion({
    cupKey: 'continentalMain',
    region: userRegion,
    tierRole: 'main',
    name: contNames.main,
    scope: 'continental_main',
    participants: regionParts.main,
    totalLeagueRounds,
    seasonYear: career.seasonYear || 2026,
    prizeRound: 2.5,
    prizeChampion: 18,
  });

  const continentalSecondary = buildContinentalCupByRegion({
    cupKey: 'continentalSecondary',
    region: userRegion,
    tierRole: 'secondary',
    name: contNames.secondary,
    scope: 'continental_secondary',
    participants: regionParts.secondary,
    totalLeagueRounds,
    seasonYear: career.seasonYear || 2026,
    prizeRound: 1.5,
    prizeChampion: 10.5,
  });

  const cups = {
    national,
    continentalMain,
    continentalSecondary,
  };

  if (contNames.tertiary && regionParts.tertiary) {
    cups.continentalTertiary = buildContinentalCupByRegion({
      cupKey: 'continentalTertiary',
      region: userRegion,
      tierRole: 'tertiary',
      name: contNames.tertiary,
      scope: 'continental_tertiary',
      participants: regionParts.tertiary,
      totalLeagueRounds,
      seasonYear: career.seasonYear || 2026,
      prizeRound: 1.0,
      prizeChampion: 6.5,
    });
  }

  return cups;
}

export function createWorldCups({
  career,
  allCountriesData = [],
  prevWorldRankings = null,
}) {
  if (!career) return {};
  const totalLeagueRounds =
    (career.userTier === 1 ? career.tier1?.fixtures?.length : career.tier2?.fixtures?.length) || 18;
  const userRegion = getCountryRegion(career.countryCode, career.continent);
  const countryClubsMap = buildCountryClubsMap({ career, allCountriesData });
  const worldCups = {};

  for (const region of ['uefa', 'conmebol', 'concacaf']) {
    if (region === userRegion) continue;
    const sampleCode =
      region === 'uefa' ? 'eng' : region === 'conmebol' ? 'arg' : 'mex';
    const meta = getContinentalCupMeta(sampleCode, region === 'uefa' ? 'europe' : 'america');
    const parts = buildRegionCupParticipants({
      region,
      countryClubsMap,
      career,
      prevT1Ranking: null,
      prevWorldRankings,
      prevCupChampions: null,
      includeExternalPlayers: false,
    });

    if (parts.main.clubIds.length >= 8) {
      const k = `${region}_main`;
      worldCups[k] = buildContinentalCupByRegion({
        cupKey: k,
        region,
        tierRole: 'main',
        name: meta.main,
        scope: 'world_cup',
        participants: parts.main,
        totalLeagueRounds,
        seasonYear: career.seasonYear || 2026,
        prizeRound: 0,
        prizeChampion: 0,
      });
    }
    if (parts.secondary.clubIds.length >= 8) {
      const k = `${region}_secondary`;
      worldCups[k] = buildContinentalCupByRegion({
        cupKey: k,
        region,
        tierRole: 'secondary',
        name: meta.secondary,
        scope: 'world_cup',
        participants: parts.secondary,
        totalLeagueRounds,
        seasonYear: career.seasonYear || 2026,
        prizeRound: 0,
        prizeChampion: 0,
      });
    }
    if (meta.tertiary && parts.tertiary && parts.tertiary.clubIds.length >= 8) {
      const k = `${region}_tertiary`;
      worldCups[k] = buildContinentalCupByRegion({
        cupKey: k,
        region,
        tierRole: 'tertiary',
        name: meta.tertiary,
        scope: 'world_cup',
        participants: parts.tertiary,
        totalLeagueRounds,
        seasonYear: career.seasonYear || 2026,
        prizeRound: 0,
        prizeChampion: 0,
      });
    }
  }

  return worldCups;
}

export function ensureCareerWorldCups(career, allCountriesData = []) {
  if (!career) return career;
  const hasWorldCups = career.worldCups && Object.keys(career.worldCups).length > 0;
  if (!hasWorldCups && (allCountriesData.length > 0 || career.world?.leagues)) {
    career.worldCups = createWorldCups({ career, allCountriesData });
    simulateDueCupRounds(career);
  }
  return career;
}

export function getCupClubById(career, cup, clubId, { playable = false } = {}) {
  if (!clubId) return null;
  const wrap = (c) => (playable ? ensureClubPlayableForLive(c) : c);
  const local =
    career?.tier1?.clubs?.find((c) => c.id === clubId) ||
    career?.tier2?.clubs?.find((c) => c.id === clubId);
  if (local) return wrap(local);

  const ext = cup?.externalClubs?.find((c) => c.id === clubId);
  if (ext) return wrap(ext);

  const reg = cup?.clubRegistry?.[clubId];
  if (reg) return wrap(reg);

  for (const lg of Object.values(career?.world?.leagues || {})) {
    const wc = lg.clubs?.find((c) => c.id === clubId);
    if (wc) {
      return wrap({
        ...wc,
        countryCode: lg.countryCode,
        countryFlag: lg.countryFlag,
      });
    }
  }
  return null;
}

export function computeGroupStandings(group, clubRegistry = {}, career = null, cup = null) {
  const table = new Map();
  for (const id of group?.clubIds || []) {
    const club = clubRegistry[id] || getCupClubById(career, cup, id);
    table.set(id, {
      clubId: id,
      name: club?.name || id,
      shortName: club?.shortName || id.slice(0, 3).toUpperCase(),
      logo: club?.logo || null,
      colors: club?.colors || ['#183A30', '#E3A524'],
      countryCode: club?.countryCode || '',
      countryFlag: club?.countryFlag || COUNTRY_FLAGS_MAP[club?.countryCode] || '',
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      form: [],
    });
  }

  for (const md of group?.matchdays || []) {
    for (const m of md) {
      if (!m.played) continue;
      const h = table.get(m.homeId);
      const a = table.get(m.awayId);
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
        h.form.push('G');
        a.lost += 1;
        a.form.push('P');
      } else if (m.awayGoals > m.homeGoals) {
        a.won += 1;
        a.pts += 3;
        a.form.push('G');
        h.lost += 1;
        h.form.push('P');
      } else {
        h.drawn += 1;
        a.drawn += 1;
        h.pts += 1;
        a.pts += 1;
        h.form.push('E');
        a.form.push('E');
      }
    }
  }

  const rows = Array.from(table.values()).map((r) => ({
    ...r,
    gd: r.gf - r.ga,
    form: r.form.slice(-5),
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

export function computeLeaguePhaseStandings(cup, career = null) {
  const lp = cup?.leaguePhase;
  if (!lp) return [];
  const table = new Map();
  for (const id of lp.clubIds || []) {
    const club = cup.clubRegistry?.[id] || getCupClubById(career, cup, id);
    table.set(id, {
      clubId: id,
      name: club?.name || id,
      shortName: club?.shortName || id.slice(0, 3).toUpperCase(),
      logo: club?.logo || null,
      colors: club?.colors || ['#183A30', '#E3A524'],
      countryCode: club?.countryCode || '',
      countryFlag: club?.countryFlag || COUNTRY_FLAGS_MAP[club?.countryCode] || '',
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      form: [],
    });
  }

  for (const md of lp.matchdays || []) {
    for (const m of md) {
      if (!m.played) continue;
      const h = table.get(m.homeId);
      const a = table.get(m.awayId);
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
        h.form.push('G');
        a.lost += 1;
        a.form.push('P');
      } else if (m.awayGoals > m.homeGoals) {
        a.won += 1;
        a.pts += 3;
        a.form.push('G');
        h.lost += 1;
        h.form.push('P');
      } else {
        h.drawn += 1;
        a.drawn += 1;
        h.pts += 1;
        a.pts += 1;
        h.form.push('E');
        a.form.push('E');
      }
    }
  }

  const rows = Array.from(table.values()).map((r) => ({
    ...r,
    gd: r.gf - r.ga,
    form: r.form.slice(-5),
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

function getSiblingMainCup(career, cup) {
  if (!career || !cup) return null;
  if (career.cups?.continentalSecondary === cup || cup.key === 'continentalSecondary') {
    return career.cups?.continentalMain || null;
  }
  if (cup.key === 'conmebol_secondary') {
    return career.worldCups?.conmebol_main || null;
  }
  return null;
}

export function getCupCurrentStep(cup) {
  if (!cup || cup.finished) return null;
  if (cup.formatVersion !== 2) {
    const idx = cup.stageIndex ?? 0;
    return {
      phase: 'legacy',
      dueRound: cup.triggerRounds?.[idx] ?? 999,
      stageLabel: cup.stageNames?.[idx] || 'Eliminatoria',
      matches: cup.rounds?.[idx] || [],
      isKnockout: true,
    };
  }

  if (cup.groupPhase && !cup.groupPhase.finished) {
    const mdIdx = cup.groupPhase.playedMatchdays || 0;
    return {
      phase: 'group',
      matchdayIndex: mdIdx,
      dueRound: cup.groupPhase.triggerRounds?.[mdIdx] ?? 999,
      stageLabel: `Fase de Grupos · Fecha ${mdIdx + 1}/${cup.groupPhase.totalMatchdays}`,
      matches: cup.groupPhase.groups.flatMap((g) => g.matchdays[mdIdx] || []),
      isKnockout: false,
    };
  }

  if (cup.leaguePhase && !cup.leaguePhase.finished) {
    const mdIdx = cup.leaguePhase.playedMatchdays || 0;
    return {
      phase: 'league',
      matchdayIndex: mdIdx,
      dueRound: cup.leaguePhase.triggerRounds?.[mdIdx] ?? 999,
      stageLabel: `Fase de Liga · Fecha ${mdIdx + 1}/${cup.leaguePhase.totalMatchdays}`,
      matches: cup.leaguePhase.matchdays[mdIdx] || [],
      isKnockout: false,
    };
  }

  const ko = cup.knockoutPhase;
  if (!ko) return null;
  const st = ko.stages?.[ko.currentStageIndex];
  if (!st) return null;
  const legIdx = st.legIndex || 0;
  const legSuffix = st.twoLegged ? (legIdx === 0 ? ' (Ida)' : ' (Vuelta)') : '';
  return {
    phase: 'knockout',
    stage: st,
    stageIndex: ko.currentStageIndex,
    legIndex: legIdx,
    dueRound: st.triggerRounds?.[legIdx] ?? 999,
    stageLabel: `${st.name}${legSuffix}`,
    matches: (st.ties || []).map((t) => (legIdx === 0 ? t.leg1 : t.leg2)).filter(Boolean),
    isKnockout: !st.twoLegged || legIdx === 1,
  };
}

export function getCupDueRound(cup, career = null) {
  if (!cup || cup.finished) return 999;
  const step = getCupCurrentStep(cup);
  if (!step) return 999;
  // Si es Sudamericana y está en etapa de playoffs sin armar todavía porque Libertadores no cerró grupos
  if (
    step.phase === 'knockout' &&
    step.stage?.key === 'playoffs' &&
    step.stage.ties.length === 0 &&
    cup.region === 'conmebol'
  ) {
    const mainCup = getSiblingMainCup(career, cup);
    if (mainCup && mainCup.groupPhase && !mainCup.groupPhase.finished) {
      return Math.max(step.dueRound, 999);
    }
  }
  return step.dueRound;
}

export function isUserInCup(cup, userClubId) {
  if (!cup || !userClubId) return false;
  if (cup.formatVersion !== 2) {
    return Boolean(
      cup.rounds?.[0]?.some((m) => m.homeId === userClubId || m.awayId === userClubId)
    );
  }
  if (cup.clubRegistry && cup.clubRegistry[userClubId]) return true;
  if (cup.groupPhase) {
    return cup.groupPhase.groups.some((g) => g.clubIds.includes(userClubId));
  }
  if (cup.leaguePhase) {
    return cup.leaguePhase.clubIds.includes(userClubId);
  }
  return Boolean(
    cup.knockoutPhase?.stages?.some((s) =>
      s.ties?.some((t) => t.teamAId === userClubId || t.teamBId === userClubId)
    )
  );
}

export function getPendingUserCupMatch(career) {
  if (!career?.cups) return null;
  for (const cupKey of ['national', 'continentalMain', 'continentalSecondary', 'continentalTertiary']) {
    const cup = career.cups[cupKey];
    if (!cup || cup.finished) continue;
    const step = getCupCurrentStep(cup);
    if (!step) continue;
    const dueRound = getCupDueRound(cup, career);
    if ((career.currentRound || 0) < dueRound) continue;

    const match = (step.matches || []).find(
      (m) => m && !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
    );
    if (!match) continue;

    let priorHomeGoals = null;
    let priorAwayGoals = null;
    let skipExtraTime = false;
    let matchModeLabel = 'Eliminación Directa';

    if (step.phase === 'group') {
      matchModeLabel = 'Fase de Grupos';
    } else if (step.phase === 'league') {
      matchModeLabel = 'Fase de Liga';
    } else if (step.phase === 'knockout' && step.stage) {
      skipExtraTime = Boolean(step.stage.skipExtraTime);
      if (step.stage.twoLegged && step.legIndex === 0) {
        matchModeLabel = 'Ida (Serie a 2 partidos)';
      } else if (step.stage.twoLegged && step.legIndex === 1) {
        const tie = step.stage.ties.find((t) => t.leg2?.id === match.id);
        if (tie?.leg1?.played) {
          // leg2 tiene homeId = teamAId, awayId = teamBId. En leg1: home = teamB, away = teamA.
          priorHomeGoals = tie.leg1.awayGoals;
          priorAwayGoals = tie.leg1.homeGoals;
          matchModeLabel = `Vuelta · Ida: ${tie.leg1.awayGoals}-${tie.leg1.homeGoals}`;
        } else {
          matchModeLabel = 'Vuelta (Serie a 2 partidos)';
        }
      } else if (step.stage.key === 'final') {
        matchModeLabel = 'Final Única';
      }
    }

    return {
      cupKey,
      cup,
      match,
      homeClub: ensureClubPlayableForLive(getCupClubById(career, cup, match.homeId)),
      awayClub: ensureClubPlayableForLive(getCupClubById(career, cup, match.awayId)),
      stageLabel: step.stageLabel,
      matchModeLabel,
      isKnockout: step.isKnockout,
      priorHomeGoals,
      priorAwayGoals,
      skipExtraTime,
    };
  }
  return null;
}

export function getCupMatchPlayMeta(career, cupKey, match) {
  const cup = career?.cups?.[cupKey];
  if (!cup || !match) {
    return {
      isKnockout: true,
      priorHomeGoals: null,
      priorAwayGoals: null,
      skipExtraTime: false,
      label: 'Copa',
    };
  }
  const step = getCupCurrentStep(cup);
  if (!step) {
    return {
      isKnockout: true,
      priorHomeGoals: null,
      priorAwayGoals: null,
      skipExtraTime: false,
      label: cup.name,
    };
  }
  let priorHomeGoals = null;
  let priorAwayGoals = null;
  let skipExtraTime = false;
  if (step.phase === 'knockout' && step.stage) {
    skipExtraTime = Boolean(step.stage.skipExtraTime);
    if (step.stage.twoLegged && step.legIndex === 1) {
      const tie = step.stage.ties.find((t) => t.leg2?.id === match.id);
      if (tie?.leg1?.played) {
        priorHomeGoals = tie.leg1.awayGoals;
        priorAwayGoals = tie.leg1.homeGoals;
      }
    }
  }
  return {
    isKnockout: Boolean(step.isKnockout),
    priorHomeGoals,
    priorAwayGoals,
    skipExtraTime,
    label: `${cup.name} · ${step.stageLabel}`,
  };
}

function samplePoissonGoals(expected) {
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

function simulateFastCupMatch(
  homeClub,
  awayClub,
  { isKnockout = false, priorHomeGoals = 0, priorAwayGoals = 0, skipExtraTime = false } = {}
) {
  const homeOvr = homeClub?.ratings?.overall || homeClub?.ovr || homeClub?.baseOvr || 72;
  const awayOvr = awayClub?.ratings?.overall || awayClub?.ovr || awayClub?.baseOvr || 72;
  const homeAdv = isKnockout ? 1.5 : 2.1;
  const diff = (homeOvr + homeAdv - awayOvr) / 10.5;
  const homeExp = clamp(1.36 + diff * 0.62, 0.35, 3.35);
  const awayExp = clamp(1.12 - diff * 0.56, 0.28, 3.05);

  let homeGoals = samplePoissonGoals(homeExp);
  let awayGoals = samplePoissonGoals(awayExp);
  let penalties = null;

  if (isKnockout && homeGoals + (priorHomeGoals || 0) === awayGoals + (priorAwayGoals || 0)) {
    if (!skipExtraTime) {
      if (Math.random() < 0.28) {
        if (Math.random() < 0.54) homeGoals += 1;
        else awayGoals += 1;
      }
    }
    if (homeGoals + (priorHomeGoals || 0) === awayGoals + (priorAwayGoals || 0)) {
      let ph = 0;
      let pa = 0;
      for (let k = 0; k < 5; k += 1) {
        if (Math.random() < 0.76) ph += 1;
        if (Math.random() < 0.74) pa += 1;
      }
      while (ph === pa) {
        const gh = Math.random() < 0.75;
        const ga = Math.random() < 0.75;
        if (gh) ph += 1;
        if (ga) pa += 1;
      }
      penalties = { home: ph, away: pa };
    }
  }

  return { homeGoals, awayGoals, penalties };
}

function applyCupFatigueToClub(club, sideTeam, goalsFor, goalsAgainst) {
  if (!club || !sideTeam) return;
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

function transferClubAssetsBetweenCups(sourceCup, targetCup, clubId) {
  if (!sourceCup || !targetCup || !clubId) return;
  if (sourceCup.clubRegistry?.[clubId]) {
    targetCup.clubRegistry = targetCup.clubRegistry || {};
    targetCup.clubRegistry[clubId] = { ...sourceCup.clubRegistry[clubId] };
  }
  const ext = sourceCup.externalClubs?.find((c) => c.id === clubId);
  if (ext) {
    targetCup.externalClubs = targetCup.externalClubs || [];
    if (!targetCup.externalClubs.some((c) => c.id === clubId)) {
      targetCup.externalClubs.push(structuredClone(ext));
    }
  }
}

function creditCupChampion(career, cupKey, cup, champId, userPlayedInRound, userWonInRound) {
  const champClub = getCupClubById(career, cup, champId);
  cup.championId = champId;
  cup.championName = champClub?.name || champId;
  cup.finished = true;

  const isUserCup = cup.scope !== 'world_cup';
  const userLocalClub =
    career.tier1?.clubs?.find((c) => c.id === career.userClubId) ||
    career.tier2?.clubs?.find((c) => c.id === career.userClubId);

  if (isUserCup && champId === career.userClubId && userLocalClub) {
    userLocalClub.budget = Math.round((userLocalClub.budget + (cup.prizeChampion || 0)) * 10) / 10;
    recordFinanceEntry(career, `Premio Campeón ${cup.name}`, cup.prizeChampion || 0);
    if (!career.trophies) {
      career.trophies = {
        league: 0,
        tier2: 0,
        nationalCup: 0,
        continentalMain: 0,
        continentalSecondary: 0,
        continentalTertiary: 0,
      };
    }
    if (cupKey === 'national') career.trophies.nationalCup += 1;
    else if (cupKey === 'continentalMain') career.trophies.continentalMain += 1;
    else if (cupKey === 'continentalSecondary') career.trophies.continentalSecondary += 1;
    else if (cupKey === 'continentalTertiary') {
      career.trophies.continentalTertiary = (career.trophies.continentalTertiary || 0) + 1;
    }
  } else {
    // Sumar título al club en career.world.leagues si corresponde (para el Ranking Mundial)
    for (const lg of Object.values(career.world?.leagues || {})) {
      const wc = lg.clubs?.find((c) => c.id === champId);
      if (wc) {
        wc.titles = (wc.titles || 0) + 1;
        break;
      }
    }
  }

  if (isUserCup && userPlayedInRound) {
    updateBoardConfidenceAfterMatch(career, {
      won: userWonInRound,
      isCup: true,
      cupWon: champId === career.userClubId,
    });
  }

  const shouldAnnounce =
    isUserCup ||
    cupKey.endsWith('_main') ||
    cupKey.endsWith('_secondary');
  if (shouldAnnounce) {
    if (!Array.isArray(career.news)) career.news = [];
    career.news.unshift(`¡${cup.championName} se consagró campeón de la ${cup.name}!`);
    career.news = career.news.slice(0, 30);
  }
}

function tryWireSudamericanaPlayoff(career, sudamericanaCup) {
  if (!sudamericanaCup || sudamericanaCup.region !== 'conmebol') return false;
  const ko = sudamericanaCup.knockoutPhase;
  const poStage = ko?.stages?.[0];
  if (!poStage || poStage.key !== 'playoffs' || poStage.ties.length > 0) return false;

  const mainCup = getSiblingMainCup(career, sudamericanaCup);
  if (!mainCup || !mainCup.groupPhase?.finished || !Array.isArray(mainCup.thirdPlaceIds)) {
    return false;
  }

  const runnersUp = sudamericanaCup.groupRunnersUpIds || [];
  const thirds = mainCup.thirdPlaceIds || [];
  if (runnersUp.length === 0 || thirds.length === 0) return false;

  for (const tid of thirds) {
    transferClubAssetsBetweenCups(mainCup, sudamericanaCup, tid);
  }

  const ties = [];
  const count = Math.min(runnersUp.length, thirds.length);
  for (let i = 0; i < count; i += 1) {
    // El 2° de Sudamericana define de local en la vuelta
    ties.push(
      createKnockoutTie(`${sudamericanaCup.key}-po-m${i + 1}`, runnersUp[i], thirds[count - 1 - i], true)
    );
  }
  poStage.ties = ties;
  ko.active = true;

  if (thirds.includes(career?.userClubId) && sudamericanaCup.scope !== 'world_cup') {
    career.news = career.news || [];
    career.news.unshift(
      `Tras quedar 3° en su grupo de Libertadores, tu club disputará el Playoff de ${sudamericanaCup.name}.`
    );
    career.news = career.news.slice(0, 30);
  }
  return true;
}

function advanceCupAfterGroupPhase(career, cup) {
  const gp = cup.groupPhase;
  if (!gp || gp.finished) return;
  gp.finished = true;

  const standingsList = gp.groups.map((g) => computeGroupStandings(g, cup.clubRegistry, career, cup));
  const winners = standingsList.map((rows) => rows[0]?.clubId).filter(Boolean);
  const runnersUp = standingsList.map((rows) => rows[1]?.clubId).filter(Boolean);
  const thirds = standingsList.map((rows) => rows[2]?.clubId).filter(Boolean);

  if (cup.region === 'conmebol' && (cup.key === 'continentalMain' || cup.key === 'conmebol_main')) {
    // Libertadores -> 1° vs 2° cruzados (A1 vs B2, B1 vs A2, ...) y 3° bajan a Sudamericana
    cup.thirdPlaceIds = thirds;
    const r16Stage = cup.knockoutPhase.stages[0];
    const ties = [];
    for (let i = 0; i < winners.length; i += 1) {
      const pairIdx = i % 2 === 0 ? i + 1 : i - 1;
      const opp = runnersUp[pairIdx] || runnersUp[winners.length - 1 - i];
      if (winners[i] && opp) {
        ties.push(createKnockoutTie(`${cup.key}-r16-m${i + 1}`, winners[i], opp, true));
      }
    }
    r16Stage.ties = ties;
    cup.knockoutPhase.active = true;
    cup.knockoutPhase.currentStageIndex = 0;

    // Intentar armar playoff de Sudamericana si ya terminó sus grupos también
    const secCup =
      cup.key === 'continentalMain'
        ? career?.cups?.continentalSecondary
        : career?.worldCups?.conmebol_secondary;
    if (secCup?.groupPhase?.finished) {
      tryWireSudamericanaPlayoff(career, secCup);
    }
    return;
  }

  if (cup.region === 'conmebol' && (cup.key === 'continentalSecondary' || cup.key === 'conmebol_secondary')) {
    // Sudamericana -> guarda 1° y 2°, e intenta armar playoff contra 3° de Libertadores
    cup.groupWinnersIds = winners;
    cup.groupRunnersUpIds = runnersUp;
    cup.knockoutPhase.active = true;
    cup.knockoutPhase.currentStageIndex = 0;
    tryWireSudamericanaPlayoff(career, cup);
    return;
  }

  // Leagues Cup (partido único desde Octavos)
  const r16Stage = cup.knockoutPhase.stages[0];
  const ties = [];
  for (let i = 0; i < winners.length; i += 1) {
    const pairIdx = i % 2 === 0 ? i + 1 : i - 1;
    const opp = runnersUp[pairIdx] || runnersUp[winners.length - 1 - i];
    if (winners[i] && opp) {
      ties.push(createKnockoutTie(`${cup.key}-r16-m${i + 1}`, winners[i], opp, false));
    }
  }
  r16Stage.ties = ties;
  cup.knockoutPhase.active = true;
  cup.knockoutPhase.currentStageIndex = 0;
}

function advanceCupAfterLeaguePhase(cup, career) {
  const lp = cup.leaguePhase;
  if (!lp || lp.finished) return;
  lp.finished = true;

  const standings = computeLeaguePhaseStandings(cup, career);
  const top8 = standings.slice(0, 8).map((r) => r.clubId);
  const seededPO = standings.slice(8, 16).map((r) => r.clubId); // 9..16 definen en casa
  const unseededPO = standings.slice(16, 24).map((r) => r.clubId); // 17..24

  cup.top8Ids = top8;
  const poStage = cup.knockoutPhase.stages[0];
  const ties = [];
  for (let i = 0; i < seededPO.length; i += 1) {
    const teamA = seededPO[i];
    const teamB = unseededPO[unseededPO.length - 1 - i];
    if (teamA && teamB) {
      ties.push(createKnockoutTie(`${cup.key}-po-m${i + 1}`, teamA, teamB, true));
    }
  }
  poStage.ties = ties;
  cup.knockoutPhase.active = true;
  cup.knockoutPhase.currentStageIndex = 0;
}

function advanceCupAfterKnockoutStage(career, cupKey, cup, stageIdx, userPlayedInRound, userWonInRound) {
  const ko = cup.knockoutPhase;
  const st = ko.stages[stageIdx];
  st.finished = true;

  const winners = st.ties.map((t) => {
    const w = getTieWinnerId(t);
    t.winnerId = w;
    return w;
  }).filter(Boolean);

  const isUserCup = cup.scope !== 'world_cup';
  const userLocalClub =
    career.tier1?.clubs?.find((c) => c.id === career.userClubId) ||
    career.tier2?.clubs?.find((c) => c.id === career.userClubId);

  if (stageIdx >= ko.stages.length - 1 || winners.length <= 1) {
    creditCupChampion(career, cupKey, cup, winners[0], userPlayedInRound, userWonInRound);
    return;
  }

  if (isUserCup && userPlayedInRound) {
    updateBoardConfidenceAfterMatch(career, {
      won: userWonInRound,
      isCup: true,
      cupWon: false,
    });
  }

  const nextStage = ko.stages[stageIdx + 1];
  if (isUserCup && winners.includes(career.userClubId) && userLocalClub) {
    userLocalClub.budget = Math.round((userLocalClub.budget + (cup.prizeRound || 0)) * 10) / 10;
    recordFinanceEntry(career, `Premio pase ${cup.name}`, cup.prizeRound || 0);
    career.news = career.news || [];
    career.news.unshift(
      `${userLocalClub.name} avanzó a ${nextStage.name} de la ${cup.name} (+€${cup.prizeRound}M).`
    );
    career.news = career.news.slice(0, 30);
  }

  const nextTies = [];
  if (st.key === 'playoffs' && nextStage.key === 'r16') {
    const seeds =
      cup.region === 'uefa' ? cup.top8Ids || [] : cup.groupWinnersIds || [];
    for (let i = 0; i < Math.min(seeds.length, winners.length); i += 1) {
      nextTies.push(
        createKnockoutTie(
          `${cup.key}-${nextStage.key}-m${i + 1}`,
          seeds[i],
          winners[winners.length - 1 - i],
          nextStage.twoLegged
        )
      );
    }
  } else {
    for (let i = 0; i < winners.length; i += 2) {
      if (winners[i] && winners[i + 1]) {
        nextTies.push(
          createKnockoutTie(
            `${cup.key}-${nextStage.key}-m${i / 2 + 1}`,
            winners[i],
            winners[i + 1],
            nextStage.twoLegged
          )
        );
      }
    }
  }

  nextStage.ties = nextTies;
  ko.currentStageIndex = stageIdx + 1;
}

function playLegacyCupRound(career, cupKey, cup, overrideLiveMatch) {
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
      const home = ensureClubPlayableForLive(getCupClubById(career, cup, m.homeId));
      const away = ensureClubPlayableForLive(getCupClubById(career, cup, m.awayId));
      if (!home || !away) continue;
      if (m.homeId === career.userClubId || m.awayId === career.userClubId) {
        simResult = simulateInstantMatch(m, home, away, { isKnockout: true });
      } else {
        simResult = simulateFastCupMatch(home, away, { isKnockout: true });
      }
    }

    m.played = true;
    m.homeGoals = simResult.homeGoals;
    m.awayGoals = simResult.awayGoals;
    m.penalties = simResult.penalties || null;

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
    creditCupChampion(career, cupKey, cup, winners[0], userPlayedInRound, userWonInRound);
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

export function playOrSimCupRound(career, cupKey, overrideLiveMatch = null) {
  const cup = career?.cups?.[cupKey] || career?.worldCups?.[cupKey];
  if (!cup || cup.finished) return false;

  if (cup.formatVersion !== 2) {
    return playLegacyCupRound(career, cupKey, cup, overrideLiveMatch);
  }

  // Asegurar playoff de Sudamericana si ya está disponible
  if (cup.region === 'conmebol' && cup.groupPhase?.finished) {
    tryWireSudamericanaPlayoff(career, cup);
  }

  const step = getCupCurrentStep(cup);
  if (!step || !step.matches || step.matches.length === 0) return false;

  const isUserCup = cup.scope !== 'world_cup';
  const userLocalClub = isUserCup
    ? career.tier1?.clubs?.find((c) => c.id === career.userClubId) ||
      career.tier2?.clubs?.find((c) => c.id === career.userClubId)
    : null;

  let userPlayedInRound = false;
  let userWonInRound = false;
  let userTiedInAggOrDraw = false;

  for (const m of step.matches) {
    if (m.played) continue;

    let priorHomeGoals = 0;
    let priorAwayGoals = 0;
    let skipExtraTime = false;
    if (step.phase === 'knockout' && step.stage) {
      skipExtraTime = Boolean(step.stage.skipExtraTime);
      if (step.stage.twoLegged && step.legIndex === 1) {
        const tie = step.stage.ties.find((t) => t.leg2?.id === m.id);
        if (tie?.leg1?.played) {
          priorHomeGoals = tie.leg1.awayGoals || 0;
          priorAwayGoals = tie.leg1.homeGoals || 0;
        }
      }
    }

    const isOverride = overrideLiveMatch && overrideLiveMatch.fixtureId === m.id;
    let simResult = overrideLiveMatch;

    if (!isOverride) {
      const involvesUser =
        isUserCup && (m.homeId === career.userClubId || m.awayId === career.userClubId);
      const home = getCupClubById(career, cup, m.homeId);
      const away = getCupClubById(career, cup, m.awayId);
      if (!home || !away) continue;

      if (involvesUser) {
        simResult = simulateInstantMatch(
          m,
          ensureClubPlayableForLive(home),
          ensureClubPlayableForLive(away),
          {
            isKnockout: step.isKnockout,
            priorHomeGoals,
            priorAwayGoals,
            skipExtraTime,
          }
        );
      } else {
        simResult = simulateFastCupMatch(home, away, {
          isKnockout: step.isKnockout,
          priorHomeGoals,
          priorAwayGoals,
          skipExtraTime,
        });
      }
    }

    m.played = true;
    m.homeGoals = simResult.homeGoals;
    m.awayGoals = simResult.awayGoals;
    m.penalties = simResult.penalties || null;

    if (isUserCup && m.homeId === career.userClubId && userLocalClub) {
      applyCupFatigueToClub(userLocalClub, simResult.home, simResult.homeGoals, simResult.awayGoals);
      userPlayedInRound = true;
      userWonInRound =
        simResult.homeGoals + priorHomeGoals > simResult.awayGoals + priorAwayGoals ||
        Boolean(simResult.penalties && simResult.penalties.home > simResult.penalties.away);
      userTiedInAggOrDraw = simResult.homeGoals === simResult.awayGoals && !simResult.penalties;
    } else if (isUserCup && m.awayId === career.userClubId && userLocalClub) {
      applyCupFatigueToClub(userLocalClub, simResult.away, simResult.awayGoals, simResult.homeGoals);
      userPlayedInRound = true;
      userWonInRound =
        simResult.awayGoals + priorAwayGoals > simResult.homeGoals + priorHomeGoals ||
        Boolean(simResult.penalties && simResult.penalties.away > simResult.penalties.home);
      userTiedInAggOrDraw = simResult.homeGoals === simResult.awayGoals && !simResult.penalties;
    }
  }

  if (isUserCup && userPlayedInRound && userLocalClub) {
    const gate = cup.scope === 'national' ? 0.6 : cup.scope === 'continental_main' ? 1.1 : 0.7;
    userLocalClub.budget = Math.round((userLocalClub.budget + gate) * 10) / 10;
    recordFinanceEntry(career, `Taquilla ${cup.name} (${step.stageLabel})`, gate);
  }

  if (step.phase === 'group') {
    cup.groupPhase.playedMatchdays += 1;
    if (isUserCup && userPlayedInRound) {
      updateBoardConfidenceAfterMatch(career, {
        won: userWonInRound,
        drew: userTiedInAggOrDraw,
        isCup: true,
        cupWon: false,
      });
    }
    if (cup.groupPhase.playedMatchdays >= cup.groupPhase.totalMatchdays) {
      advanceCupAfterGroupPhase(career, cup);
    }
    return true;
  }

  if (step.phase === 'league') {
    cup.leaguePhase.playedMatchdays += 1;
    if (isUserCup && userPlayedInRound) {
      updateBoardConfidenceAfterMatch(career, {
        won: userWonInRound,
        drew: userTiedInAggOrDraw,
        isCup: true,
        cupWon: false,
      });
    }
    if (cup.leaguePhase.playedMatchdays >= cup.leaguePhase.totalMatchdays) {
      advanceCupAfterLeaguePhase(cup, career);
    }
    return true;
  }

  // Fase eliminatoria
  const ko = cup.knockoutPhase;
  const st = ko.stages[ko.currentStageIndex];
  if (st.twoLegged && st.legIndex === 0) {
    st.legIndex = 1;
    if (isUserCup && userPlayedInRound) {
      updateBoardConfidenceAfterMatch(career, {
        won: userWonInRound,
        drew: userTiedInAggOrDraw,
        isCup: true,
        cupWon: false,
      });
    }
    return true;
  }

  advanceCupAfterKnockoutStage(
    career,
    cupKey,
    cup,
    ko.currentStageIndex,
    userPlayedInRound,
    userWonInRound
  );
  return true;
}

export function simulateDueCupRounds(career) {
  if (!career) return;
  const processCupDict = (dict, checkUser) => {
    if (!dict) return;
    for (const [cupKey, cup] of Object.entries(dict)) {
      if (!cup || cup.finished) continue;
      let guard = 0;
      while (!cup.finished && guard < 24) {
        guard += 1;
        if (cup.region === 'conmebol' && cup.groupPhase?.finished) {
          tryWireSudamericanaPlayoff(career, cup);
        }
        const dueRound = getCupDueRound(cup, career);
        if ((career.currentRound || 0) < dueRound) break;
        const step = getCupCurrentStep(cup);
        if (!step || !step.matches || step.matches.length === 0) break;
        if (checkUser) {
          const involvesUser = step.matches.some(
            (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
          );
          if (involvesUser) break;
        }
        const ok = playOrSimCupRound(career, cupKey, null);
        if (!ok) break;
      }
    }
  };

  // Dos pasadas para que si Libertadores cerró grupos habilite Sudamericana
  processCupDict(career.cups, true);
  processCupDict(career.cups, true);
  processCupDict(career.worldCups, false);
  processCupDict(career.worldCups, false);
}

export function finishRemainingCups(career) {
  if (!career) return;
  const finishDict = (dict, checkUser) => {
    if (!dict) return;
    for (const [cupKey, cup] of Object.entries(dict)) {
      if (!cup || cup.finished) continue;
      let guard = 0;
      while (!cup.finished && guard < 24) {
        guard += 1;
        if (cup.region === 'conmebol' && cup.groupPhase?.finished) {
          tryWireSudamericanaPlayoff(career, cup);
        }
        const step = getCupCurrentStep(cup);
        if (!step || !step.matches || step.matches.length === 0) break;
        if (checkUser) {
          const involvesUser = step.matches.some(
            (m) => !m.played && (m.homeId === career.userClubId || m.awayId === career.userClubId)
          );
          if (involvesUser) break;
        }
        const ok = playOrSimCupRound(career, cupKey, null);
        if (!ok) break;
      }
    }
  };

  finishDict(career.cups, true);
  finishDict(career.cups, true);
  finishDict(career.worldCups, false);
  finishDict(career.worldCups, false);
}

export function upgradeLegacyContinentalCups(career, allCountriesData = []) {
  if (!career || !allCountriesData.length) return career;
  const newCups = createSeasonCups({ career, allCountriesData });
  if (!career.cups) {
    career.cups = newCups;
  } else {
    career.cups.continentalMain = newCups.continentalMain;
    career.cups.continentalSecondary = newCups.continentalSecondary;
    if (newCups.continentalTertiary) {
      career.cups.continentalTertiary = newCups.continentalTertiary;
    } else {
      delete career.cups.continentalTertiary;
    }
  }
  if (!career.worldCups || Object.keys(career.worldCups).length === 0) {
    career.worldCups = createWorldCups({ career, allCountriesData });
  }
  simulateDueCupRounds(career);
  return career;
}

export function getUserCupSchedule(career) {
  if (!career?.cups) return [];
  const items = [];
  for (const cupKey of ['national', 'continentalMain', 'continentalSecondary', 'continentalTertiary']) {
    const cup = career.cups[cupKey];
    if (!cup) continue;

    if (cup.formatVersion !== 2) {
      (cup.rounds || []).forEach((matches, sIdx) => {
        const m = (matches || []).find(
          (f) => f.homeId === career.userClubId || f.awayId === career.userClubId
        );
        if (!m) return;
        const isHome = m.homeId === career.userClubId;
        const opp = getCupClubById(career, cup, isHome ? m.awayId : m.homeId);
        items.push({
          id: `${cupKey}-${m.id}`,
          cupName: cup.name,
          stageLabel: cup.stageNames?.[sIdx] || 'Eliminatoria',
          dueRound: (cup.triggerRounds?.[sIdx] ?? 0) + 1,
          isHome,
          opp,
          match: m,
        });
      });
      continue;
    }

    if (cup.groupPhase) {
      for (const group of cup.groupPhase.groups) {
        if (!group.clubIds.includes(career.userClubId)) continue;
        group.matchdays.forEach((matches, mdIdx) => {
          const m = matches.find(
            (f) => f.homeId === career.userClubId || f.awayId === career.userClubId
          );
          if (!m) return;
          const isHome = m.homeId === career.userClubId;
          items.push({
            id: `${cupKey}-${m.id}`,
            cupName: cup.name,
            stageLabel: `${group.name} · F${mdIdx + 1}`,
            dueRound: (cup.groupPhase.triggerRounds?.[mdIdx] ?? 0) + 1,
            isHome,
            opp: getCupClubById(career, cup, isHome ? m.awayId : m.homeId),
            match: m,
          });
        });
      }
    }

    if (cup.leaguePhase && cup.leaguePhase.clubIds.includes(career.userClubId)) {
      cup.leaguePhase.matchdays.forEach((matches, mdIdx) => {
        const m = matches.find(
          (f) => f.homeId === career.userClubId || f.awayId === career.userClubId
        );
        if (!m) return;
        const isHome = m.homeId === career.userClubId;
        items.push({
          id: `${cupKey}-${m.id}`,
          cupName: cup.name,
          stageLabel: `Fase de Liga · F${mdIdx + 1}`,
          dueRound: (cup.leaguePhase.triggerRounds?.[mdIdx] ?? 0) + 1,
          isHome,
          opp: getCupClubById(career, cup, isHome ? m.awayId : m.homeId),
          match: m,
        });
      });
    }

    for (const st of cup.knockoutPhase?.stages || []) {
      for (const tie of st.ties || []) {
        if (tie.teamAId !== career.userClubId && tie.teamBId !== career.userClubId) continue;
        [tie.leg1, tie.leg2].forEach((m, legIdx) => {
          if (!m) return;
          const isHome = m.homeId === career.userClubId;
          const suffix = st.twoLegged ? (legIdx === 0 ? ' (Ida)' : ' (Vuelta)') : '';
          items.push({
            id: `${cupKey}-${m.id}`,
            cupName: cup.name,
            stageLabel: `${st.name}${suffix}`,
            dueRound: (st.triggerRounds?.[legIdx] ?? 0) + 1,
            isHome,
            opp: getCupClubById(career, cup, isHome ? m.awayId : m.homeId),
            match: m,
          });
        });
      }
    }
  }
  return items;
}
