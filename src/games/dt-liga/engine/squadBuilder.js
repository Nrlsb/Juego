import {
  COUNTRY_NATS,
  FORMATIONS,
  KNOWN_PLAYER_ROLES,
  NAME_POOLS,
  POS_DEFAULT_ROLE,
  POS_ORDER,
  ROLE_META,
  getRoleSlotCompatibility,
} from './constants.js';

function normalizePersonName(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function seededHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seedInput) {
  let state = typeof seedInput === 'number' ? seedInput >>> 0 : seededHash(String(seedInput));
  if (state === 0) state = 123456789;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function derivePlayerStats(ovr, pos, seedKey) {
  const rng = createSeededRng(`${seedKey}-${ovr}-${pos}`);
  const jitter = () => Math.round((rng() - 0.5) * 8);
  const base = ovr;

  if (pos === 'GK') {
    return {
      pac: clamp(Math.round(base * 0.62) + jitter(), 35, 82),
      sho: clamp(Math.round(base * 0.45) + jitter(), 28, 70),
      pas: clamp(base - 4 + jitter(), 45, 92),
      dri: clamp(Math.round(base * 0.58) + jitter(), 35, 80),
      def: clamp(base + 2 + jitter(), 50, 96),
      phy: clamp(base + jitter(), 50, 94),
    };
  }
  if (pos === 'DEF') {
    return {
      pac: clamp(base - 2 + jitter(), 45, 94),
      sho: clamp(base - 15 + jitter(), 35, 84),
      pas: clamp(base - 4 + jitter(), 48, 90),
      dri: clamp(base - 7 + jitter(), 44, 88),
      def: clamp(base + 4 + jitter(), 52, 95),
      phy: clamp(base + 3 + jitter(), 52, 95),
    };
  }
  if (pos === 'MID') {
    return {
      pac: clamp(base - 1 + jitter(), 48, 94),
      sho: clamp(base - 4 + jitter(), 45, 91),
      pas: clamp(base + 4 + jitter(), 54, 95),
      dri: clamp(base + 3 + jitter(), 52, 95),
      def: clamp(base - 6 + jitter(), 40, 89),
      phy: clamp(base - 2 + jitter(), 48, 91),
    };
  }
  return {
    pac: clamp(base + 3 + jitter(), 52, 97),
    sho: clamp(base + 4 + jitter(), 54, 96),
    pas: clamp(base - 4 + jitter(), 46, 90),
    dri: clamp(base + 2 + jitter(), 52, 96),
    def: clamp(base - 24 + jitter(), 25, 76),
    phy: clamp(base - 2 + jitter(), 46, 92),
  };
}

export function estimatePlayerValue(ovr, age, pot) {
  const effectiveOvr = Math.max(55, ovr);
  const expBase = Math.pow(1.148, effectiveOvr - 60);
  const ageFactor =
    age <= 21 ? 1.38 : age <= 25 ? 1.22 : age <= 28 ? 1.05 : age <= 31 ? 0.78 : age <= 34 ? 0.48 : 0.25;
  const potBonus = pot > ovr ? 1 + (pot - ovr) * 0.045 : 1;
  const rawMillion = 0.22 * expBase * ageFactor * potBonus;
  const rounded = Math.round(clamp(rawMillion, 0.2, 165) * 10) / 10;
  return rounded;
}

export function estimatePlayerWage(valueMillions) {
  // Salario mensual simbólico en M€ (para display e información)
  return Math.round(clamp(valueMillions * 0.025, 0.02, 2.2) * 100) / 100;
}

export function normalizePlayer(raw, clubId, idx, defaultNat = 'INT') {
  const ovr = clamp(Math.round(Number(raw.ovr) || 68), 52, 95);
  const pot = clamp(Math.round(Number(raw.pot) || ovr), ovr, 96);
  const age = clamp(Math.round(Number(raw.age) || 24), 16, 44);
  const pos = ['GK', 'DEF', 'MID', 'FWD'].includes(raw.pos) ? raw.pos : 'MID';
  const role =
    raw.role && ROLE_META[raw.role]?.pos === pos
      ? raw.role
      : KNOWN_PLAYER_ROLES[normalizePersonName(raw.name)] &&
        ROLE_META[KNOWN_PLAYER_ROLES[normalizePersonName(raw.name)]]?.pos === pos
      ? KNOWN_PLAYER_ROLES[normalizePersonName(raw.name)]
      : null;
  const id = raw.id || `${clubId}-p${idx}`;
  const stats = raw.stats && typeof raw.stats === 'object'
    ? {
        pac: clamp(Number(raw.stats.pac) || ovr, 25, 99),
        sho: clamp(Number(raw.stats.sho) || ovr, 25, 99),
        pas: clamp(Number(raw.stats.pas) || ovr, 25, 99),
        dri: clamp(Number(raw.stats.dri) || ovr, 25, 99),
        def: clamp(Number(raw.stats.def) || ovr, 25, 99),
        phy: clamp(Number(raw.stats.phy) || ovr, 25, 99),
      }
    : derivePlayerStats(ovr, pos, `${clubId}-${raw.name || idx}`);
  const value = typeof raw.value === 'number' ? raw.value : estimatePlayerValue(ovr, age, pot);
  const wage = typeof raw.wage === 'number' ? raw.wage : estimatePlayerWage(value);

  return {
    id,
    name: String(raw.name || `Jugador ${idx + 1}`),
    pos,
    role: role || POS_DEFAULT_ROLE[pos] || 'MC',
    jersey: raw.jersey ? Number(raw.jersey) : null,
    age,
    nat: raw.nat || defaultNat,
    ovr,
    pot,
    stats,
    value,
    wage,
    stamina: clamp(Number(raw.stamina ?? 100), 20, 100),
    morale: clamp(Number(raw.morale ?? 76), 20, 100),
    yellowCards: Number(raw.yellowCards || 0),
    suspendedRounds: Number(raw.suspendedRounds || 0),
    injuredRounds: Number(raw.injuredRounds || 0),
    isYouth: Boolean(raw.isYouth),
    loanInfo: raw.loanInfo || null,
    youthXp: Number(raw.youthXp || 0),
    seasonStats: raw.seasonStats || {
      apps: 0,
      goals: 0,
      assists: 0,
      yellow: 0,
      red: 0,
      cleanSheets: 0,
      ratingSum: 0,
    },
  };
}

export function generateYouthOrFillPlayer({ countryCode, clubId, pos, targetOvr, idx, isYouth = false }) {
  const pool = NAME_POOLS[countryCode] || NAME_POOLS.arg;
  const rng = createSeededRng(`${clubId}-fill-${pos}-${idx}-${targetOvr}`);
  const first = pool.first[Math.floor(rng() * pool.first.length)];
  const last = pool.last[Math.floor(rng() * pool.last.length)];
  const age = isYouth ? 17 + Math.floor(rng() * 3) : 19 + Math.floor(rng() * 12);
  const ovr = clamp(Math.round(targetOvr + (rng() - 0.5) * 4), 55, 86);
  const pot = isYouth
    ? clamp(ovr + 8 + Math.floor(rng() * 9), ovr + 4, 89)
    : clamp(ovr + (age < 23 ? Math.floor(rng() * 6) : 0), ovr, 88);

  return normalizePlayer(
    {
      id: `${clubId}-${isYouth ? 'yth' : 'gen'}-${pos.toLowerCase()}-${idx}-${Math.floor(rng() * 999)}`,
      name: `${first} ${last}`,
      pos,
      age,
      nat: COUNTRY_NATS[countryCode] || 'INT',
      ovr,
      pot,
      isYouth,
    },
    clubId,
    idx,
    COUNTRY_NATS[countryCode] || 'INT'
  );
}

export function ensureSquadDepth(players, clubId, countryCode, baseOvr) {
  const list = [...players];
  const counts = { GK: 0, DEF: 0, MID: 0, FWD: 0 };
  list.forEach((p) => {
    counts[p.pos] = (counts[p.pos] || 0) + 1;
  });

  const minReq = { GK: 2, DEF: 6, MID: 5, FWD: 5 };
  let fillIdx = list.length + 1;

  for (const pos of ['GK', 'DEF', 'MID', 'FWD']) {
    while (counts[pos] < minReq[pos]) {
      const targetOvr = baseOvr - 2 - (counts[pos] === 0 ? 0 : 2);
      list.push(
        generateYouthOrFillPlayer({
          countryCode,
          clubId,
          pos,
          targetOvr,
          idx: fillIdx,
        })
      );
      counts[pos] += 1;
      fillIdx += 1;
    }
  }

  return list.sort((a, b) => {
    const posDiff = (POS_ORDER[a.pos] ?? 9) - (POS_ORDER[b.pos] ?? 9);
    if (posDiff !== 0) return posDiff;
    return b.ovr - a.ovr;
  });
}

export function assignBalancedRolesToPlayers(players, clubId = 'club') {
  const defPattern = ['DFC', 'DFC', 'LI', 'LD', 'DFC', 'LI', 'LD', 'DFC'];
  const midPattern = ['MCD', 'MC', 'MCO', 'MC', 'MI', 'MD', 'MCD', 'MC'];
  const fwdPattern = ['DC', 'EI', 'ED', 'DC', 'EI', 'ED'];
  const counters = { DEF: 0, MID: 0, FWD: 0 };

  // Ordenar temporalmente por OVR descendente para repartir roles equilibrados entre titulares
  const byOvr = [...players].sort((a, b) => b.ovr - a.ovr);
  const assignedMap = new Map();

  for (const p of byOvr) {
    if (p.pos === 'GK') {
      assignedMap.set(p.id, 'POR');
      continue;
    }

    const known = KNOWN_PLAYER_ROLES[normalizePersonName(p.name)];
    if (known && ROLE_META[known]?.pos === p.pos) {
      assignedMap.set(p.id, known);
      continue;
    }

    // Si ya traía un rol específico distinto al genérico por defecto, respetarlo
    if (p.role && ROLE_META[p.role]?.pos === p.pos && p._explicitRole) {
      assignedMap.set(p.id, p.role);
      continue;
    }

    // Heurística por dorsal si existe
    const j = Number(p.jersey);
    let role = null;
    if (p.pos === 'DEF') {
      if (j === 3 || j === 13 || j === 19) role = 'LI';
      else if (j === 2 || j === 12 || j === 22) role = 'LD';
      else if (j === 4 || j === 5 || j === 6 || j === 14 || j === 15) role = 'DFC';
      else {
        const idx = counters.DEF;
        counters.DEF += 1;
        role = defPattern[idx % defPattern.length];
      }
    } else if (p.pos === 'MID') {
      if (j === 5 || j === 6 || j === 16) role = 'MCD';
      else if (j === 10 || j === 20 || j === 21) role = 'MCO';
      else if (j === 7 || j === 11) role = j === 11 ? 'MI' : 'MD';
      else {
        const idx = counters.MID;
        counters.MID += 1;
        role = midPattern[idx % midPattern.length];
      }
    } else if (p.pos === 'FWD') {
      if (j === 9 || j === 19 || j === 29) role = 'DC';
      else if (j === 11 || j === 17) role = 'EI';
      else if (j === 7 || j === 27) role = 'ED';
      else {
        const idx = counters.FWD;
        counters.FWD += 1;
        role = fwdPattern[idx % fwdPattern.length];
      }
    }

    if (!role) {
      const h = seededHash(`${clubId}-${p.name}`);
      role =
        p.pos === 'DEF'
          ? defPattern[h % defPattern.length]
          : p.pos === 'MID'
          ? midPattern[h % midPattern.length]
          : fwdPattern[h % fwdPattern.length];
    }
    assignedMap.set(p.id, role);
  }

  return players.map((p) => ({
    ...p,
    role: assignedMap.get(p.id) || p.role || POS_DEFAULT_ROLE[p.pos],
  }));
}

export function ensureCareerPlayerRoles(career) {
  if (!career) return career;
  for (const div of [career.tier1, career.tier2]) {
    if (!div?.clubs) continue;
    for (const club of div.clubs) {
      club.players = assignBalancedRolesToPlayers(club.players || [], club.id);
      club.ratings = calculateClubRatings(club);
    }
  }
  return career;
}

export function isPlayerAvailable(player) {
  return player && player.suspendedRounds <= 0 && player.injuredRounds <= 0;
}

export function getEffectiveSlotOvr(player, slotPos, slotRole = null) {
  if (!player) return 45;
  const compat = getRoleSlotCompatibility(player.role, player.pos, slotRole, slotPos);
  const staminaFactor = 0.72 + (clamp(player.stamina, 25, 100) / 100) * 0.28;
  const moraleFactor = 0.92 + (clamp(player.morale, 20, 100) / 100) * 0.1;
  return player.ovr * compat * staminaFactor * moraleFactor;
}

export function autoPickLineup(players, formationId = '4-3-3', options = {}) {
  const mode = ['fitness', 'mixed'].includes(options.mode) ? options.mode : 'ovr';
  const formation = FORMATIONS[formationId] || FORMATIONS['4-3-3'];
  const available = players.filter(isPlayerAvailable);
  const pool = available.length >= 11 ? [...available] : [...players];
  const usedIds = new Set();
  const starters = new Array(formation.slots.length).fill(null);

  // Primera pasada: llenar cada slot priorizando rol específico, posición natural y OVR / mixto / físico
  formation.slots.forEach((slot, idx) => {
    const candidates = pool
      .filter((p) => !usedIds.has(p.id))
      .sort((a, b) => {
        const aExact = a.role === slot.role ? 10 : a.pos === slot.pos ? (mode === 'fitness' ? 14 : 6) : 0;
        const bExact = b.role === slot.role ? 10 : b.pos === slot.pos ? (mode === 'fitness' ? 14 : 6) : 0;
        const availA = isPlayerAvailable(a) ? 20 : -30;
        const availB = isPlayerAvailable(b) ? 20 : -30;
        if (mode === 'fitness') {
          const scoreA = a.stamina * 1.45 + getEffectiveSlotOvr(a, slot.pos, slot.role) * 0.65 + aExact + availA;
          const scoreB = b.stamina * 1.45 + getEffectiveSlotOvr(b, slot.pos, slot.role) * 0.65 + bExact + availB;
          return scoreB - scoreA;
        }
        if (mode === 'mixed') {
          const fatiguePenA = a.stamina < 68 ? -12 : 0;
          const fatiguePenB = b.stamina < 68 ? -12 : 0;
          const scoreA = getEffectiveSlotOvr(a, slot.pos, slot.role) * 1.05 + a.stamina * 0.55 + aExact + availA + fatiguePenA;
          const scoreB = getEffectiveSlotOvr(b, slot.pos, slot.role) * 1.05 + b.stamina * 0.55 + bExact + availB + fatiguePenB;
          return scoreB - scoreA;
        }
        const scoreA = getEffectiveSlotOvr(a, slot.pos, slot.role) + aExact + availA;
        const scoreB = getEffectiveSlotOvr(b, slot.pos, slot.role) + bExact + availB;
        return scoreB - scoreA;
      });
    if (candidates[0]) {
      starters[idx] = candidates[0].id;
      usedIds.add(candidates[0].id);
    }
  });

  const bench = players
    .filter((p) => !usedIds.has(p.id) && isPlayerAvailable(p))
    .sort((a, b) => {
      if (mode === 'fitness') return b.stamina - a.stamina || b.ovr - a.ovr;
      if (mode === 'mixed') return (b.ovr * 0.65 + b.stamina * 0.35) - (a.ovr * 0.65 + a.stamina * 0.35);
      return b.ovr - a.ovr || b.stamina - a.stamina;
    })
    .slice(0, 7)
    .map((p) => p.id);

  return {
    formation: formation.id,
    starters,
    bench,
  };
}

export function calculateClubRatings(club) {
  const formation = FORMATIONS[club.tactics?.formation] || FORMATIONS['4-3-3'];
  const playerMap = new Map(club.players.map((p) => [p.id, p]));
  const starters = club.lineup?.starters || [];

  let atkSum = 0;
  let atkCount = 0;
  let midSum = 0;
  let midCount = 0;
  let defSum = 0;
  let defCount = 0;
  let gkRating = 65;
  let compatTotal = 0;
  let totalSum = 0;
  let validCount = 0;

  formation.slots.forEach((slot, idx) => {
    const p = playerMap.get(starters[idx]);
    if (!p) return;
    const eff = getEffectiveSlotOvr(p, slot.pos, slot.role);
    const compat = getRoleSlotCompatibility(p.role, p.pos, slot.role, slot.pos);
    compatTotal += compat;
    totalSum += eff;
    validCount += 1;

    if (slot.pos === 'GK') {
      gkRating = Math.round(eff);
    } else if (slot.pos === 'DEF') {
      defSum += eff;
      defCount += 1;
    } else if (slot.pos === 'MID') {
      midSum += eff;
      midCount += 1;
    } else if (slot.pos === 'FWD') {
      atkSum += eff;
      atkCount += 1;
    }
  });

  const overall = validCount > 0 ? Math.round(totalSum / validCount) : club.baseOvr || 70;
  const defense = defCount > 0 ? Math.round((defSum / defCount) * 0.78 + gkRating * 0.22) : overall;
  const midfield = midCount > 0 ? Math.round(midSum / midCount) : overall;
  const attack = atkCount > 0 ? Math.round(atkSum / atkCount) : overall;
  const chemistry = validCount > 0 ? Math.round((compatTotal / validCount) * 100) : 80;

  return {
    overall,
    attack,
    midfield,
    defense,
    gk: gkRating,
    chemistry,
  };
}

export function normalizeClub(rawClub, countryCode, tier) {
  const defaultNat = COUNTRY_NATS[countryCode] || 'INT';
  const baseOvr = Number(rawClub.baseOvr) || (tier === 1 ? 73 : 66);
  const rawPlayers = Array.isArray(rawClub.players) ? rawClub.players : [];
  const normalizedPlayers = rawPlayers.map((p, idx) => ({
    ...normalizePlayer(p, rawClub.id, idx, defaultNat),
    _explicitRole: Boolean(p.role),
  }));
  const withDepth = ensureSquadDepth(normalizedPlayers, rawClub.id, countryCode, baseOvr);
  const players = assignBalancedRolesToPlayers(withDepth, rawClub.id).map(
    ({ _explicitRole, ...rest }) => rest
  );
  const formation = FORMATIONS[rawClub.tactics?.formation] ? rawClub.tactics.formation : '4-3-3';
  const lineup = rawClub.lineup?.starters?.length === 11
    ? rawClub.lineup
    : autoPickLineup(players, formation);

  const club = {
    id: rawClub.id,
    name: rawClub.name,
    shortName: rawClub.shortName || rawClub.name.slice(0, 3).toUpperCase(),
    logo: rawClub.logo || null,
    colors: Array.isArray(rawClub.colors) && rawClub.colors.length >= 2
      ? rawClub.colors
      : ['#183A30', '#E3A524'],
    stadium: rawClub.stadium || `Estadio ${rawClub.name}`,
    budget: Number(rawClub.budget ?? (tier === 1 ? 20 : 6)),
    prestige: Number(rawClub.prestige ?? baseOvr),
    baseOvr,
    countryCode,
    players,
    tactics: {
      formation,
      mentality: rawClub.tactics?.mentality || 'balanced',
      pressing: rawClub.tactics?.pressing || 'medium',
    },
    lineup,
  };

  club.ratings = calculateClubRatings(club);
  return club;
}

export function normalizeCountryData(countryJson) {
  const code = countryJson.code;
  const buildDivision = (rawDiv, tier) => ({
    id: rawDiv.id,
    name: rawDiv.name,
    tier,
    relegationDirect: rawDiv.relegationDirect ?? (tier === 1 ? 2 : 0),
    continentalSpots: rawDiv.continentalSpots ?? (tier === 1 ? 4 : 0),
    promotionDirect: rawDiv.promotionDirect ?? (tier === 2 ? 1 : 0),
    promotionPlayoff: rawDiv.promotionPlayoff ?? (tier === 2 ? 4 : 0),
    clubs: (rawDiv.clubs || []).map((c) => normalizeClub(c, code, tier)),
  });

  return {
    code,
    name: countryJson.name,
    continent: countryJson.continent,
    flag: countryJson.flag,
    tier1: buildDivision(countryJson.tier1, 1),
    tier2: buildDivision(countryJson.tier2, 2),
  };
}
