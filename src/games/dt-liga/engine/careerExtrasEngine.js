import { COUNTRY_NATS, NAME_POOLS } from './constants.js';
import { generateRoundRobin } from './fixtureGenerator.js';
import {
  autoPickLineup,
  calculateClubRatings,
  clamp,
  estimatePlayerValue,
  estimatePlayerWage,
  generateYouthOrFillPlayer,
  normalizePlayer,
} from './squadBuilder.js';
import {
  createTransferRecord,
  createWorldState,
  pickRandomWorldBuyer,
  recordTransfer,
  syncWorldClubAfterUserBuy,
} from './worldEngine.js';

function normText(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const DERBIES_BY_COUNTRY = {
  arg: [
    { a: ['river'], b: ['boca'], label: 'Superclásico' },
    { a: ['racing'], b: ['independiente'], label: 'Clásico de Avellaneda' },
    { a: ['san lorenzo'], b: ['huracan'], label: 'Clásico Porteño' },
    { a: ['rosario central'], b: ['newell'], label: 'Clásico Rosarino' },
    { a: ['estudiantes'], b: ['gimnasia'], label: 'Clásico Platense' },
    { a: ['talleres'], b: ['belgrano'], label: 'Clásico Cordobés' },
    { a: ['lanus'], b: ['banfield'], label: 'Clásico del Sur' },
  ],
  bra: [
    { a: ['flamengo'], b: ['fluminense'], label: 'Fla-Flu' },
    { a: ['palmeiras'], b: ['corinthians'], label: 'Derby Paulista' },
    { a: ['sao paulo'], b: ['santos'], label: 'San-São' },
    { a: ['gremio'], b: ['internacional'], label: 'Gre-Nal' },
    { a: ['atletico mineiro'], b: ['cruzeiro'], label: 'Clásico Mineiro' },
  ],
  mex: [
    { a: ['america'], b: ['guadalajara', 'chivas'], label: 'Clásico Nacional' },
    { a: ['monterrey'], b: ['tigres'], label: 'Clásico Regiomontano' },
    { a: ['cruz azul'], b: ['pumas', 'unam'], label: 'Clásico Capitalino' },
  ],
  col: [
    { a: ['nacional'], b: ['millonarios'], label: 'Clásico Colombiano' },
    { a: ['america'], b: ['deportivo cali', 'cali'], label: 'Clásico Vallecaucano' },
    { a: ['santa fe'], b: ['millonarios'], label: 'Clásico Capitalino' },
  ],
  chi: [
    { a: ['colo'], b: ['universidad de chile'], label: 'Superclásico Chileno' },
    { a: ['colo'], b: ['universidad catolica'], label: 'Clásico Albo-Cruzado' },
  ],
  usa: [
    { a: ['galaxy'], b: ['lafc', 'los angeles fc'], label: 'El Tráfico' },
    { a: ['inter miami'], b: ['orlando'], label: 'Clásico de Florida' },
    { a: ['seattle'], b: ['portland'], label: 'Cascadia Derby' },
  ],
  eng: [
    { a: ['liverpool'], b: ['manchester united'], label: 'North West Derby' },
    { a: ['arsenal'], b: ['tottenham'], label: 'North London Derby' },
    { a: ['manchester city'], b: ['manchester united'], label: 'Manchester Derby' },
    { a: ['chelsea'], b: ['arsenal'], label: 'London Derby' },
    { a: ['liverpool'], b: ['everton'], label: 'Merseyside Derby' },
  ],
  esp: [
    { a: ['real madrid'], b: ['barcelona'], label: 'El Clásico' },
    { a: ['real madrid'], b: ['atletico'], label: 'Derbi Madrileño' },
    { a: ['sevilla'], b: ['betis'], label: 'Derbi Sevillano' },
    { a: ['athletic'], b: ['real sociedad'], label: 'Derbi Vasco' },
  ],
  ita: [
    { a: ['inter'], b: ['milan'], label: 'Derby della Madonnina' },
    { a: ['juventus'], b: ['inter'], label: "Derby d'Italia" },
    { a: ['roma'], b: ['lazio'], label: 'Derby della Capitale' },
    { a: ['juventus'], b: ['torino'], label: 'Derby della Mole' },
  ],
  ger: [
    { a: ['bayern'], b: ['dortmund'], label: 'Der Klassiker' },
    { a: ['dortmund'], b: ['schalke'], label: 'Revierderby' },
    { a: ['bayern'], b: ['leipzig'], label: 'Duelo de Potencias' },
  ],
  fra: [
    { a: ['paris'], b: ['marseille'], label: 'Le Classique' },
    { a: ['lyon'], b: ['saint'], label: 'Derby du Rhône' },
    { a: ['paris'], b: ['monaco'], label: 'Choque de Élite' },
  ],
  ned: [
    { a: ['ajax'], b: ['feyenoord'], label: 'De Klassieker' },
    { a: ['ajax'], b: ['psv'], label: 'De Topper' },
  ],
  sco: [
    { a: ['celtic'], b: ['rangers'], label: 'Old Firm' },
    { a: ['hearts'], b: ['hibernian'], label: 'Edinburgh Derby' },
  ],
};

function matchesAnyKeyword(clubNameNorm, keywords) {
  return keywords.some((kw) => clubNameNorm.includes(kw));
}

export function getMatchDerbyInfo(countryCode, homeClub, awayClub, standings = null) {
  if (!homeClub || !awayClub) return null;
  const hName = normText(homeClub.name);
  const aName = normText(awayClub.name);
  const list = DERBIES_BY_COUNTRY[countryCode] || [];

  for (const item of list) {
    const ab = matchesAnyKeyword(hName, item.a) && matchesAnyKeyword(aName, item.b);
    const ba = matchesAnyKeyword(hName, item.b) && matchesAnyKeyword(aName, item.a);
    if (ab || ba) {
      return { isDerby: true, label: item.label, isHistorical: true };
    }
  }

  if (Array.isArray(standings) && standings.length >= 6) {
    const hRow = standings.find((r) => r.clubId === homeClub.id);
    const aRow = standings.find((r) => r.clubId === awayClub.id);
    if (hRow && aRow && hRow.played >= 4 && hRow.pos <= 3 && aRow.pos <= 3) {
      return { isDerby: true, label: 'Duelo de Punteros', isHistorical: false };
    }
  }

  return null;
}

// ==========================================
// 1. ENTRENAMIENTO SEMANAL
// ==========================================

export const TRAINING_MODES = {
  balanced: {
    id: 'balanced',
    label: 'Equilibrado',
    desc: 'Mantiene forma física y progreso balanceado.',
    atkMult: 1,
    defMult: 1,
    injuryMult: 1,
    staminaBonus: 2,
  },
  recovery: {
    id: 'recovery',
    label: 'Recuperación Física',
    desc: '+8% energía extra por fecha y -35% riesgo de lesiones.',
    atkMult: 0.99,
    defMult: 0.99,
    injuryMult: 0.65,
    staminaBonus: 8,
  },
  attack: {
    id: 'attack',
    label: 'Enfoque Ofensivo',
    desc: '+2.5% ataque en partido y entrena definición y pase.',
    atkMult: 1.025,
    defMult: 0.99,
    injuryMult: 1.05,
    staminaBonus: -2,
  },
  defense: {
    id: 'defense',
    label: 'Bloque Defensivo',
    desc: '+2.5% defensa en partido y entrena marca y físico.',
    atkMult: 0.99,
    defMult: 1.025,
    injuryMult: 1.05,
    staminaBonus: -2,
  },
  youth: {
    id: 'youth',
    label: 'Desarrollo Juvenil',
    desc: 'Acelera el crecimiento de jugadores ≤ 22 años fecha a fecha.',
    atkMult: 1,
    defMult: 1,
    injuryMult: 0.95,
    staminaBonus: 0,
  },
};

function getUserClubFromCareer(career) {
  const div = career.userTier === 1 ? career.tier1 : career.tier2;
  return div?.clubs?.find((c) => c.id === career.userClubId) || null;
}

function pushNews(career, headline) {
  if (!Array.isArray(career.news)) career.news = [];
  career.news.unshift(headline);
  career.news = career.news.slice(0, 30);
}

export function applyWeeklyTraining(career) {
  if (!career) return;
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return;

  const mode = TRAINING_MODES[career.training] || TRAINING_MODES.balanced;

  if (mode.staminaBonus !== 0) {
    for (const p of userClub.players) {
      p.stamina = clamp(Math.round(p.stamina + mode.staminaBonus), 30, 100);
    }
  }

  if (mode.id === 'attack') {
    const candidates = userClub.players.filter(
      (p) => (p.pos === 'FWD' || p.pos === 'MID') && p.age <= 29 && p.ovr < p.pot
    );
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const keys = ['sho', 'dri', 'pas'];
      const statKey = keys[Math.floor(Math.random() * keys.length)];
      pick.stats[statKey] = clamp((pick.stats[statKey] || pick.ovr) + 1, 25, 99);
      pick.youthXp = (pick.youthXp || 0) + 25;
      if (pick.youthXp >= 100 && pick.ovr < pick.pot) {
        pick.youthXp -= 100;
        pick.ovr = clamp(pick.ovr + 1, 52, pick.pot);
        pick.value = estimatePlayerValue(pick.ovr, pick.age, pick.pot);
        pick.wage = estimatePlayerWage(pick.value);
        pushNews(career, `Entrenamiento ofensivo: ${pick.name} subió a ${pick.ovr} OVR.`);
      }
    }
  } else if (mode.id === 'defense') {
    const candidates = userClub.players.filter(
      (p) => (p.pos === 'DEF' || p.pos === 'GK') && p.age <= 30 && p.ovr < p.pot
    );
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const keys = ['def', 'phy', 'pas'];
      const statKey = keys[Math.floor(Math.random() * keys.length)];
      pick.stats[statKey] = clamp((pick.stats[statKey] || pick.ovr) + 1, 25, 99);
      pick.youthXp = (pick.youthXp || 0) + 25;
      if (pick.youthXp >= 100 && pick.ovr < pick.pot) {
        pick.youthXp -= 100;
        pick.ovr = clamp(pick.ovr + 1, 52, pick.pot);
        pick.value = estimatePlayerValue(pick.ovr, pick.age, pick.pot);
        pick.wage = estimatePlayerWage(pick.value);
        pushNews(career, `Trabajo defensivo: ${pick.name} subió a ${pick.ovr} OVR.`);
      }
    }
  } else if (mode.id === 'youth') {
    for (const p of userClub.players) {
      if (p.age <= 22 && p.ovr < p.pot) {
        p.youthXp = (p.youthXp || 0) + 28;
        if (p.youthXp >= 100) {
          p.youthXp -= 100;
          p.ovr = clamp(p.ovr + 1, 52, p.pot);
          const statKeys =
            p.pos === 'FWD'
              ? ['sho', 'pac', 'dri']
              : p.pos === 'MID'
              ? ['pas', 'dri', 'sho']
              : ['def', 'phy', 'pas'];
          for (const sk of statKeys) {
            p.stats[sk] = clamp((p.stats[sk] || p.ovr) + 1, 25, 99);
          }
          p.value = estimatePlayerValue(p.ovr, p.age, p.pot);
          p.wage = estimatePlayerWage(p.value);
          pushNews(
            career,
            `Progreso juvenil: ${p.name} (${p.age} años) alcanzó los ${p.ovr} OVR en Primera.`
          );
        }
      }
    }
  }

  userClub.ratings = calculateClubRatings(userClub);
}

// ==========================================
// 2. CANTERA / INFERIORES
// ==========================================

export function generateYouthBatch(career, count = 5) {
  const userClub = getUserClubFromCareer(career);
  const baseOvr = userClub?.baseOvr || (career.userTier === 1 ? 72 : 65);
  const positions = ['GK', 'DEF', 'MID', 'MID', 'FWD'];
  const batch = [];

  for (let i = 0; i < count; i += 1) {
    const pos = positions[i % positions.length];
    const targetOvr = clamp(baseOvr - 12 + Math.floor(Math.random() * 6), 56, 73);
    const p = generateYouthOrFillPlayer({
      countryCode: career.countryCode,
      clubId: userClub?.id || career.userClubId,
      pos,
      targetOvr,
      idx: Math.floor(Math.random() * 9000) + i,
      isYouth: true,
    });
    const ovr = clamp(p.ovr, 56, 73);
    const pot = clamp(ovr + 8 + Math.floor(Math.random() * 14), ovr + 6, 92);
    const age = 16 + Math.floor(Math.random() * 3);
    const value = estimatePlayerValue(ovr, age, pot);
    const normalized = normalizePlayer(
      {
        ...p,
        id: `yth-${career.seasonYear}-${Date.now()}-${i}-${Math.floor(Math.random() * 999)}`,
        age,
        ovr,
        pot,
        value,
        wage: estimatePlayerWage(value),
        isYouth: true,
      },
      userClub?.id || career.userClubId,
      i,
      COUNTRY_NATS[career.countryCode] || 'INT'
    );
    batch.push({
      ...normalized,
      potMin: clamp(pot - 4, ovr + 4, 92),
      potMax: clamp(pot + 4, ovr + 6, 94),
    });
  }
  return batch;
}

export function scoutYouthAcademy(career) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return { ok: false, error: 'Club no encontrado.' };
  const lastRound = career.youthLastScoutRound ?? -10;
  const remaining = 3 - ((career.currentRound || 0) - lastRound);
  if (remaining > 0) {
    return {
      ok: false,
      error: `Los ojeadores estarán listos en ${remaining} fecha${remaining === 1 ? '' : 's'}.`,
    };
  }
  const cost = 0.5;
  if (userClub.budget < cost) {
    return { ok: false, error: 'Necesitás €0.5M para enviar ojeadores a inferiores.' };
  }
  userClub.budget = Math.round((userClub.budget - cost) * 10) / 10;
  career.youthLastScoutRound = career.currentRound || 0;
  career.youthAcademy = generateYouthBatch(career, 5);
  recordFinanceEntry(career, 'Ojeo de divisiones inferiores', -cost);
  return { ok: true };
}

export function promoteYouthPlayer(career, youthId) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub || !Array.isArray(career.youthAcademy)) {
    return { ok: false, error: 'No se encontró la cantera.' };
  }
  const idx = career.youthAcademy.findIndex((y) => y.id === youthId);
  if (idx === -1) return { ok: false, error: 'Juvenil no encontrado.' };
  if (userClub.players.length >= 36) {
    return { ok: false, error: 'El plantel profesional alcanzó el máximo de 36 jugadores.' };
  }
  const [youth] = career.youthAcademy.splice(idx, 1);
  const { potMin, potMax, ...cleanPlayer } = youth;
  cleanPlayer.id = `${userClub.id}-yth-${Date.now()}-${Math.floor(Math.random() * 999)}`;
  cleanPlayer.stamina = 100;
  cleanPlayer.morale = 84;
  cleanPlayer.isYouth = true;
  userClub.players.push(cleanPlayer);
  userClub.lineup = autoPickLineup(userClub.players, userClub.tactics.formation);
  userClub.ratings = calculateClubRatings(userClub);
  pushNews(
    career,
    `Cantera: ${userClub.name} promovió a Primera a ${cleanPlayer.name} (${cleanPlayer.age} años, ${cleanPlayer.ovr} OVR).`
  );
  return { ok: true, player: cleanPlayer };
}

// ==========================================
// 3. ECONOMÍA REAL (SPONSORS, SALARIOS, LEDGER)
// ==========================================

export function getSponsorOffers(career) {
  const userClub = getUserClubFromCareer(career);
  const tierFactor = career.userTier === 1 ? 1.0 : 0.42;
  const prestigeFactor = clamp((userClub?.prestige || 70) / 72, 0.72, 1.5);
  const mult = tierFactor * prestigeFactor;

  return [
    {
      id: 'safe',
      name: 'Banco Nacional',
      tag: 'Ingreso Seguro',
      perRound: Math.round(0.42 * mult * 100) / 100,
      winBonus: Math.round(0.18 * mult * 100) / 100,
      objectiveBonus: Math.round(2.8 * mult * 10) / 10,
      desc: 'Mayor ingreso fijo por fecha, menor premio por partido ganado.',
    },
    {
      id: 'performance',
      name: 'AeroSport Global',
      tag: 'Equilibrado',
      perRound: Math.round(0.30 * mult * 100) / 100,
      winBonus: Math.round(0.36 * mult * 100) / 100,
      objectiveBonus: Math.round(3.8 * mult * 10) / 10,
      desc: 'Buen balance entre cuota fija y premio por victoria.',
    },
    {
      id: 'bold',
      name: 'TechBet Arena',
      tag: 'Alto Riesgo / Premio',
      perRound: Math.round(0.18 * mult * 100) / 100,
      winBonus: Math.round(0.56 * mult * 100) / 100,
      objectiveBonus: Math.round(5.4 * mult * 10) / 10,
      desc: 'Fijo bajo, pero paga fortunas si ganás y cumplís el objetivo.',
    },
  ];
}

export function getClubWagePerRound(club) {
  if (!club?.players?.length) return 0;
  const totalWage = club.players.reduce((sum, p) => sum + (Number(p.wage) || 0.04), 0);
  return Math.round(totalWage * 0.16 * 100) / 100;
}

export function recordFinanceEntry(career, label, amount) {
  if (!career) return;
  if (!career.finances) {
    career.finances = { sponsorId: null, ledger: [], lastRoundBreakdown: null };
  }
  if (!Array.isArray(career.finances.ledger)) {
    career.finances.ledger = [];
  }
  career.finances.ledger.unshift({
    id: `fin-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    round: (career.currentRound || 0),
    seasonYear: career.seasonYear,
    label,
    amount: Math.round((Number(amount) || 0) * 100) / 100,
  });
  career.finances.ledger = career.finances.ledger.slice(0, 30);
}

export function selectSponsor(career, sponsorId) {
  const offers = getSponsorOffers(career);
  const chosen = offers.find((o) => o.id === sponsorId);
  if (!chosen) return false;
  if (!career.finances) {
    career.finances = { sponsorId: null, ledger: [], lastRoundBreakdown: null };
  }
  career.finances.sponsorId = chosen.id;
  pushNews(career, `Acuerdo comercial: ${chosen.name} es el nuevo sponsor principal.`);
  return true;
}

export function applyRoundFinances(career, { isHome = false, won = false, isDerby = false, isCup = false }) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return;
  if (!career.finances) {
    career.finances = { sponsorId: null, ledger: [], lastRoundBreakdown: null };
  }
  if (!career.finances.sponsorId) {
    career.finances.sponsorId = 'safe';
  }
  const offers = getSponsorOffers(career);
  const sponsor = offers.find((o) => o.id === career.finances.sponsorId) || offers[0];

  const sponsorFixed = isCup ? 0 : sponsor.perRound;
  const winBonus = won ? sponsor.winBonus : 0;
  const derbyBonus = isHome && isDerby ? (career.userTier === 1 ? 0.35 : 0.12) : 0;
  const wages = isCup ? 0 : getClubWagePerRound(userClub);

  const net = Math.round((sponsorFixed + winBonus + derbyBonus - wages) * 100) / 100;
  userClub.budget = Math.max(-5, Math.round((userClub.budget + net) * 10) / 10);

  career.finances.lastRoundBreakdown = {
    sponsor: sponsorFixed,
    winBonus,
    derbyBonus,
    wages,
    net,
  };
  recordFinanceEntry(
    career,
    isCup ? 'Premio/Taquilla Copa' : `Balance Fecha ${career.currentRound || 1}`,
    net
  );
}

// ==========================================
// 4. DIRECTIVA, CONFIANZA, DESPIDO Y OFERTAS
// ==========================================

export function getBoardStatusLabel(confidence) {
  if (confidence >= 75) return { key: 'Delighted', label: 'Encantada', variant: 'success' };
  if (confidence >= 45) return { key: 'Stable', label: 'Estable', variant: 'felt' };
  if (confidence >= 22) return { key: 'Warning', label: 'En alerta', variant: 'warn' };
  return { key: 'Critical', label: 'Peligro de despido', variant: 'danger' };
}

export function updateBoardConfidenceAfterMatch(
  career,
  { won = false, drew = false, isDerby = false, isCup = false, cupWon = false, standings = null }
) {
  if (!career) return;
  if (!career.board) {
    career.board = {
      confidence: 65,
      status: 'Stable',
      fired: false,
      streakWins: 0,
      streakUnbeaten: 0,
      streakLosses: 0,
      jobOffers: [],
    };
  }

  let delta = 0;
  if (won) {
    delta += isDerby ? 6 : 4;
    if (cupWon) delta += 8;
    career.board.streakWins = (career.board.streakWins || 0) + 1;
    career.board.streakUnbeaten = (career.board.streakUnbeaten || 0) + 1;
    career.board.streakLosses = 0;
  } else if (drew) {
    delta += (career.objective?.targetPos || 10) <= 2 && !isCup ? -1 : 0;
    career.board.streakWins = 0;
    career.board.streakUnbeaten = (career.board.streakUnbeaten || 0) + 1;
    career.board.streakLosses = 0;
  } else {
    delta -= isDerby ? 7 : 5;
    career.board.streakWins = 0;
    career.board.streakUnbeaten = 0;
    career.board.streakLosses = (career.board.streakLosses || 0) + 1;
  }

  if (Array.isArray(standings) && (career.currentRound || 0) >= 5 && !isCup) {
    const row = standings.find((r) => r.clubId === career.userClubId);
    const target = career.objective?.targetPos || standings.length;
    if (row) {
      if (row.pos <= target) delta += 1;
      else if (row.pos >= target + 4) delta -= 2;
    }
  }

  career.board.confidence = clamp((career.board.confidence ?? 65) + delta, 0, 100);
  career.board.status = getBoardStatusLabel(career.board.confidence).key;

  if (career.board.confidence <= 14 && (career.currentRound || 0) >= 8 && !career.board.fired) {
    career.board.fired = true;
    career.board.jobOffers = generateJobOffers(career, { reason: 'fired' });
    const userClub = getUserClubFromCareer(career);
    pushNews(
      career,
      `URGENTE: La comisión directiva de ${userClub?.name || 'tu club'} decidió despedir a ${career.managerName} por los malos resultados.`
    );
  }
}

export function generateJobOffers(career, { reason = 'season_end' } = {}) {
  const userClub = getUserClubFromCareer(career);
  const currentOvr = userClub?.ratings?.overall || userClub?.baseOvr || 70;
  const trophiesCount = Object.values(career.trophies || {}).reduce((a, b) => a + (b || 0), 0);
  const repOffset =
    reason === 'fired'
      ? -7
      : (career.board?.confidence >= 75 ? 4 : 0) + Math.min(6, trophiesCount * 2);
  const targetOvr = clamp(currentOvr + repOffset, 60, 86);

  const offers = [];

  // 1. Oferta local
  const localCandidates = [
    ...(career.tier1?.clubs || []).map((c) => ({ club: c, tier: 1, leagueName: career.tier1.name })),
    ...(career.tier2?.clubs || []).map((c) => ({ club: c, tier: 2, leagueName: career.tier2.name })),
  ]
    .filter(({ club, tier }) => {
      if (club.id === career.userClubId) return false;
      if (reason === 'fired' && tier === 1 && (club.baseOvr || 70) > currentOvr - 2) return false;
      return true;
    })
    .sort(
      (a, b) =>
        Math.abs((a.club.ratings?.overall || a.club.baseOvr) - targetOvr) -
        Math.abs((b.club.ratings?.overall || b.club.baseOvr) - targetOvr)
    );

  if (localCandidates[0]) {
    const pick = localCandidates[Math.floor(Math.random() * Math.min(3, localCandidates.length))];
    offers.push({
      id: `job-local-${pick.club.id}-${Date.now()}`,
      countryCode: career.countryCode,
      countryName: career.countryName,
      countryFlag: career.countryFlag,
      continent: career.continent,
      tier: pick.tier,
      clubId: pick.club.id,
      clubName: pick.club.name,
      clubShort: pick.club.shortName,
      clubLogo: pick.club.logo || null,
      clubColors: pick.club.colors,
      clubOvr: pick.club.ratings?.overall || pick.club.baseOvr,
      clubBudget: pick.club.budget,
      leagueName: pick.leagueName,
      objectiveHint: pick.tier === 1 ? 'Competir en Primera' : 'Pelear el Ascenso',
    });
  }

  // 2. Ofertas internacionales del mundo
  const worldCandidates = [];
  for (const lg of Object.values(career.world?.leagues || {})) {
    for (const c of lg.clubs || []) {
      worldCandidates.push({ club: c, league: lg });
    }
  }
  worldCandidates.sort(
    (a, b) =>
      Math.abs((a.club.ovr || 70) - targetOvr) - Math.abs((b.club.ovr || 70) - targetOvr)
  );

  const usedCountries = new Set();
  for (const entry of worldCandidates.slice(0, 18)) {
    if (offers.length >= 3) break;
    if (usedCountries.has(entry.league.countryCode)) continue;
    usedCountries.add(entry.league.countryCode);
    offers.push({
      id: `job-world-${entry.club.id}-${Date.now()}-${offers.length}`,
      countryCode: entry.league.countryCode,
      countryName: entry.league.countryName,
      countryFlag: entry.league.countryFlag,
      continent: entry.league.continent,
      tier: 1,
      clubId: entry.club.id,
      clubName: entry.club.name,
      clubShort: entry.club.shortName,
      clubLogo: entry.club.logo || null,
      clubColors: entry.club.colors,
      clubOvr: entry.club.ovr || entry.club.baseOvr,
      clubBudget: entry.club.budget || 12,
      leagueName: entry.league.leagueName,
      objectiveHint: 'Proyecto internacional en 1ª',
    });
  }

  return offers;
}

function computeSimpleObjective(division, clubId) {
  const sorted = [...division.clubs].sort(
    (a, b) => (b.ratings?.overall || b.baseOvr) - (a.ratings?.overall || a.baseOvr)
  );
  const rank = sorted.findIndex((c) => c.id === clubId) + 1;
  const total = sorted.length;

  if (division.tier === 1) {
    if (rank <= 2) return { targetPos: 1, label: 'Salir Campeón' };
    if (rank <= Math.max(4, Math.ceil(total * 0.35))) {
      return {
        targetPos: division.continentalSpots || 4,
        label: `Clasificar a Copas (Top ${division.continentalSpots || 4})`,
      };
    }
    if (rank <= Math.ceil(total * 0.7)) {
      const mid = Math.ceil(total * 0.65);
      return { targetPos: mid, label: `Terminar en Top ${mid}` };
    }
    const safe = total - (division.relegationDirect || 2);
    return { targetPos: safe, label: `Mantener la categoría (Top ${safe})` };
  }
  if (rank <= 2) return { targetPos: 1, label: 'Ascender directo a Primera' };
  const playoffEnd = (division.promotionDirect || 1) + (division.promotionPlayoff || 4);
  if (rank <= playoffEnd) {
    return { targetPos: playoffEnd, label: `Entrar al Reducido de Ascenso (Top ${playoffEnd})` };
  }
  const mid = Math.ceil(total * 0.75);
  return { targetPos: mid, label: `Campaña sólida (Top ${mid})` };
}

export function applyClubSwitch(
  career,
  offer,
  {
    newCountryData = null,
    continentClubsPool = [],
    allCountriesData = [],
    createCupsFn = null,
    createWorldCupsFn = null,
  } = {}
) {
  if (!career || !offer) return false;

  if (offer.countryCode === career.countryCode) {
    career.userClubId = offer.clubId;
    career.userTier = offer.tier;
    const div = offer.tier === 1 ? career.tier1 : career.tier2;
    career.objective = computeSimpleObjective(div, offer.clubId);
  } else if (newCountryData) {
    const year = career.seasonSummary ? career.seasonYear + 1 : career.seasonYear;
    if (career.seasonSummary) {
      career.seasonYear += 1;
      career.seasonNumber += 1;
    }
    career.countryCode = newCountryData.code;
    career.countryName = newCountryData.name;
    career.countryFlag = newCountryData.flag;
    career.continent = newCountryData.continent;
    career.userTier = offer.tier || 1;
    career.userClubId = offer.clubId;
    career.currentRound = 0;
    career.playoff = null;
    career.seasonSummary = null;
    career.tier1 = {
      ...newCountryData.tier1,
      fixtures: generateRoundRobin(
        newCountryData.tier1.clubs.map((c) => c.id),
        { doubleLeg: career.doubleLeg, seed: `${newCountryData.code}-t1-${year}` }
      ),
    };
    career.tier2 = {
      ...newCountryData.tier2,
      fixtures: generateRoundRobin(
        newCountryData.tier2.clubs.map((c) => c.id),
        { doubleLeg: career.doubleLeg, seed: `${newCountryData.code}-t2-${year}` }
      ),
    };
    const div = career.userTier === 1 ? career.tier1 : career.tier2;
    career.objective = computeSimpleObjective(div, offer.clubId);
    if (allCountriesData.length > 0) {
      career.world = createWorldState({
        allCountriesData,
        excludeCountryCode: newCountryData.code,
        doubleLeg: career.doubleLeg,
        seasonYear: year,
      });
    }
    if (createCupsFn) {
      career.cups = createCupsFn({ career, continentClubsPool, allCountriesData });
    }
    if (createWorldCupsFn) {
      career.worldCups = createWorldCupsFn({ career, allCountriesData });
    }
  }

  career.board = {
    confidence: 68,
    status: 'Stable',
    fired: false,
    streakWins: 0,
    streakUnbeaten: 0,
    streakLosses: 0,
    jobOffers: [],
  };
  career.incomingOffers = [];
  career.loanedOut = [];
  career.finances = {
    sponsorId: null,
    ledger: [],
    lastRoundBreakdown: null,
  };
  career.youthLastScoutRound = -10;
  career.youthAcademy = generateYouthBatch(career, 5);
  career.freeAgents = generateFreeAgentsPool(career, 24);
  pushNews(
    career,
    `Nuevo desafío: ${career.managerName} asumió la conducción de ${offer.clubName} (${offer.countryName}).`
  );
  return true;
}

// ==========================================
// 5. MERCADO DINÁMICO: AGENTES LIBRES, PRÉSTAMOS, OFERTAS ENTRANTES
// ==========================================

export function generateFreeAgentsPool(career, count = 24) {
  const countryCodes = Object.keys(NAME_POOLS);
  const positions = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD'];
  const list = [];

  for (let i = 0; i < count; i += 1) {
    const natCode = countryCodes[Math.floor(Math.random() * countryCodes.length)];
    const pool = NAME_POOLS[natCode] || NAME_POOLS.arg;
    const first = pool.first[Math.floor(Math.random() * pool.first.length)];
    const last = pool.last[Math.floor(Math.random() * pool.last.length)];
    const pos = positions[i % positions.length];
    const age = 20 + Math.floor(Math.random() * 14);
    const ovr = clamp(63 + Math.floor(Math.random() * 18), 63, 81);
    const pot = clamp(ovr + (age <= 24 ? 3 + Math.floor(Math.random() * 5) : 0), ovr, 85);
    const player = normalizePlayer(
      {
        id: `fa-${career.seasonYear || 2026}-${i}-${Math.floor(Math.random() * 9999)}`,
        name: `${first} ${last}`,
        pos,
        age,
        nat: COUNTRY_NATS[natCode] || 'INT',
        ovr,
        pot,
      },
      'free-agent',
      i,
      COUNTRY_NATS[natCode] || 'INT'
    );
    const signBonus = ovr <= 72 ? 0 : Math.round((ovr - 70) * 0.12 * 10) / 10;
    list.push({
      ...player,
      signBonus,
    });
  }

  return list.sort((a, b) => b.ovr - a.ovr);
}

export function signFreeAgent(career, agentId) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub || !Array.isArray(career.freeAgents)) {
    return { ok: false, error: 'No se encontró la lista de agentes libres.' };
  }
  const idx = career.freeAgents.findIndex((a) => a.id === agentId);
  if (idx === -1) return { ok: false, error: 'El jugador ya firmó con otro club.' };
  if (userClub.players.length >= 36) {
    return { ok: false, error: 'Tu plantel alcanzó el límite de 36 jugadores.' };
  }

  const agent = career.freeAgents[idx];
  const bonus = Number(agent.signBonus || 0);
  if (userClub.budget < bonus) {
    return { ok: false, error: `Necesitás €${bonus.toFixed(1)}M de prima para ficharlo.` };
  }

  career.freeAgents.splice(idx, 1);
  userClub.budget = Math.round((userClub.budget - bonus) * 10) / 10;
  const { signBonus, ...cleanPlayer } = agent;
  cleanPlayer.id = `${userClub.id}-fa-${Date.now()}-${Math.floor(Math.random() * 999)}`;
  cleanPlayer.stamina = 96;
  cleanPlayer.morale = 84;
  userClub.players.push(cleanPlayer);
  userClub.lineup = autoPickLineup(userClub.players, userClub.tactics.formation);
  userClub.ratings = calculateClubRatings(userClub);

  if (bonus > 0) {
    recordFinanceEntry(career, `Prima Agente Libre (${cleanPlayer.name})`, -bonus);
  }

  recordTransfer(
    career,
    createTransferRecord({
      seasonYear: career.seasonYear || 2026,
      round: (career.currentRound || 0) + 1,
      playerName: cleanPlayer.name,
      playerPos: cleanPlayer.pos,
      playerRole: cleanPlayer.role || cleanPlayer.pos,
      playerOvr: cleanPlayer.ovr,
      playerAge: cleanPlayer.age,
      fromClubId: null,
      fromClubName: 'Agente Libre',
      fromClubShort: 'LIB',
      fromCountryCode: '',
      fromCountryFlag: '',
      toClubId: userClub.id,
      toClubName: userClub.name,
      toClubShort: userClub.shortName,
      toCountryCode: career.countryCode,
      toCountryFlag: career.countryFlag,
      fee: bonus,
      isUserInvolved: true,
      type: 'free_agent',
    })
  );

  pushNews(
    career,
    `Agente Libre: ${userClub.name} incorporó sin cargo de traspaso a ${cleanPlayer.name} (${cleanPlayer.ovr} OVR).`
  );
  return { ok: true, player: cleanPlayer };
}

export function evaluateLoanRequest({ player, offerFee, buyerBudget }) {
  if (offerFee > buyerBudget) {
    return { status: 'insufficient_funds', message: 'Tu presupuesto no alcanza para el cargo del préstamo.' };
  }
  if (player.ovr >= 86) {
    return { status: 'rejected', message: `${player.name} es figura intocable y su club no lo cede a préstamo.` };
  }
  if (player.age >= 34) {
    return { status: 'rejected', message: `El club no cede veteranos; solo acepta venta definitiva.` };
  }
  const suggestedFee = Math.max(0.2, Math.round(player.value * 0.18 * 10) / 10);
  if (offerFee >= suggestedFee * 0.95) {
    return {
      status: 'accepted',
      fee: Math.round(offerFee * 10) / 10,
      message: `Préstamo acordado por €${(Math.round(offerFee * 10) / 10).toFixed(1)}M por 1 temporada.`,
    };
  }
  return {
    status: 'counter',
    counterFee: suggestedFee,
    message: `El club pide €${suggestedFee.toFixed(1)}M por el préstamo anual de ${player.name}.`,
  };
}

export function applyLoanInTransfer(
  career,
  {
    buyerClubId,
    sellerClubId = null,
    player,
    fee,
    sellerCountryName = null,
    sellerClubName = null,
    sellerClubShort = null,
    sellerCountryCode = null,
    sellerCountryFlag = null,
  }
) {
  const allClubs = [...career.tier1.clubs, ...career.tier2.clubs];
  const buyer = allClubs.find((c) => c.id === buyerClubId);
  if (!buyer || buyer.budget < fee) return false;

  let resolvedSeller = null;
  if (sellerClubId) {
    const seller = allClubs.find((c) => c.id === sellerClubId);
    if (seller) {
      if (seller.players.length <= 14) return false;
      const idx = seller.players.findIndex((p) => p.id === player.id);
      if (idx === -1) return false;
      seller.players.splice(idx, 1);
      seller.budget = Math.round((seller.budget + fee) * 10) / 10;
      seller.lineup = autoPickLineup(seller.players, seller.tactics.formation);
      seller.ratings = calculateClubRatings(seller);
      resolvedSeller = seller;
    }
  }

  buyer.budget = Math.round((buyer.budget - fee) * 10) / 10;
  const incoming = {
    ...player,
    id: `${buyer.id}-ln-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    stamina: 100,
    morale: 84,
    yellowCards: 0,
    suspendedRounds: 0,
    injuredRounds: 0,
    loanInfo: {
      isLoanIn: true,
      originClubId: resolvedSeller?.id || sellerClubId || null,
      originClubName: resolvedSeller?.name || sellerClubName || sellerCountryName || 'Exterior',
      originCountryCode: resolvedSeller ? career.countryCode : sellerCountryCode || '',
      returnSeason: (career.seasonYear || 2026) + 1,
    },
    seasonStats: { apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, cleanSheets: 0, ratingSum: 0 },
  };
  buyer.players.push(incoming);
  buyer.lineup = autoPickLineup(buyer.players, buyer.tactics.formation);
  buyer.ratings = calculateClubRatings(buyer);

  if (!sellerClubId && sellerCountryCode) {
    syncWorldClubAfterUserBuy(career, {
      countryCode: sellerCountryCode,
      clubId: player?.clubId || null,
      clubName: sellerClubName,
      playerId: player.id,
      playerName: player.name,
      playerValue: player.value,
      fee,
    });
  }

  recordFinanceEntry(career, `Préstamo entrante (${player.name})`, -fee);
  recordTransfer(
    career,
    createTransferRecord({
      seasonYear: career.seasonYear || 2026,
      round: (career.currentRound || 0) + 1,
      playerName: player.name,
      playerPos: player.pos,
      playerRole: player.role || player.pos,
      playerOvr: player.ovr,
      playerAge: player.age,
      fromClubId: resolvedSeller?.id || sellerClubId || null,
      fromClubName: resolvedSeller?.name || sellerClubName || sellerCountryName || 'Exterior',
      fromClubShort: resolvedSeller?.shortName || sellerClubShort || 'EXT',
      fromCountryCode: resolvedSeller ? career.countryCode : sellerCountryCode || '',
      fromCountryFlag: resolvedSeller ? career.countryFlag : sellerCountryFlag || '',
      toClubId: buyer.id,
      toClubName: buyer.name,
      toClubShort: buyer.shortName,
      toCountryCode: career.countryCode,
      toCountryFlag: career.countryFlag,
      fee,
      isUserInvolved: true,
      type: 'loan_in',
    })
  );

  pushNews(
    career,
    `Préstamo: ${buyer.name} sumó a préstamo a ${player.name} (${player.ovr} OVR) por 1 temporada.`
  );
  return true;
}

export function loanOutOwnPlayer(career, { playerId }) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return { ok: false, error: 'Club no encontrado.' };
  if (userClub.players.length <= 15) {
    return { ok: false, error: 'Necesitás al menos 15 jugadores para ceder a préstamo.' };
  }
  const idx = userClub.players.findIndex((p) => p.id === playerId);
  if (idx === -1) return { ok: false, error: 'Jugador no encontrado.' };
  const target = userClub.players[idx];
  if (target.loanInfo?.isLoanIn) {
    return { ok: false, error: 'No podés volver a ceder a un jugador que está a préstamo.' };
  }
  const gkCount = userClub.players.filter((p) => p.pos === 'GK').length;
  if (target.pos === 'GK' && gkCount <= 1) {
    return { ok: false, error: 'No podés ceder a tu único arquero.' };
  }

  const dest = pickRandomWorldBuyer(career, career.countryCode) || {
    clubId: null,
    clubName: 'Club Asociado',
    clubShort: 'ASO',
    countryCode: career.countryCode,
    countryFlag: career.countryFlag,
  };
  const fee = Math.max(0.1, Math.round(target.value * 0.1 * 10) / 10);

  userClub.players.splice(idx, 1);
  userClub.budget = Math.round((userClub.budget + fee) * 10) / 10;
  userClub.lineup = autoPickLineup(userClub.players, userClub.tactics.formation);
  userClub.ratings = calculateClubRatings(userClub);

  if (!Array.isArray(career.loanedOut)) career.loanedOut = [];
  career.loanedOut.push({
    ...target,
    destClubName: dest.clubName,
    destCountryFlag: dest.countryFlag,
    returnSeason: (career.seasonYear || 2026) + 1,
  });

  recordFinanceEntry(career, `Cesión a préstamo (${target.name})`, fee);
  recordTransfer(
    career,
    createTransferRecord({
      seasonYear: career.seasonYear || 2026,
      round: (career.currentRound || 0) + 1,
      playerName: target.name,
      playerPos: target.pos,
      playerRole: target.role || target.pos,
      playerOvr: target.ovr,
      playerAge: target.age,
      fromClubId: userClub.id,
      fromClubName: userClub.name,
      fromClubShort: userClub.shortName,
      fromCountryCode: career.countryCode,
      fromCountryFlag: career.countryFlag,
      toClubId: dest.clubId,
      toClubName: dest.clubName,
      toClubShort: dest.clubShort,
      toCountryCode: dest.countryCode,
      toCountryFlag: dest.countryFlag,
      fee,
      isUserInvolved: true,
      type: 'loan_out',
    })
  );

  pushNews(
    career,
    `Cesión: ${target.name} salió a préstamo a ${dest.clubName} hasta la temporada ${(career.seasonYear || 2026) + 1}.`
  );
  return { ok: true, fee, destClubName: dest.clubName };
}

export function processSeasonLoansReturn(career) {
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return;
  const allClubs = [...(career.tier1?.clubs || []), ...(career.tier2?.clubs || [])];

  // 1. Devolver jugadores que llegaron a préstamo al usuario
  const remainingPlayers = [];
  for (const p of userClub.players) {
    if (p.loanInfo?.isLoanIn) {
      const origin = allClubs.find((c) => c.id === p.loanInfo.originClubId);
      if (origin && origin.id !== userClub.id) {
        const { loanInfo, ...clean } = p;
        origin.players.push({
          ...clean,
          stamina: 100,
          morale: 76,
          yellowCards: 0,
          suspendedRounds: 0,
          injuredRounds: 0,
        });
        origin.lineup = autoPickLineup(origin.players, origin.tactics.formation);
        origin.ratings = calculateClubRatings(origin);
      }
    } else {
      remainingPlayers.push(p);
    }
  }
  userClub.players = remainingPlayers;

  // 2. Reincorporar jugadores del usuario que estaban cedidos afuera
  if (Array.isArray(career.loanedOut) && career.loanedOut.length > 0) {
    for (const loaned of career.loanedOut) {
      const nextAge = loaned.age + 1;
      let nextOvr = loaned.ovr;
      if (nextAge <= 23 && loaned.ovr < loaned.pot) {
        nextOvr = Math.min(loaned.pot, loaned.ovr + 1 + Math.floor(Math.random() * 2));
      }
      const nextVal = estimatePlayerValue(nextOvr, nextAge, loaned.pot);
      const { destClubName, destCountryFlag, returnSeason, ...clean } = loaned;
      userClub.players.push({
        ...clean,
        age: nextAge,
        ovr: nextOvr,
        value: nextVal,
        wage: estimatePlayerWage(nextVal),
        stamina: 100,
        morale: 80,
        yellowCards: 0,
        suspendedRounds: 0,
        injuredRounds: 0,
        seasonStats: { apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, cleanSheets: 0, ratingSum: 0 },
      });
    }
    pushNews(
      career,
      `Fin de cesiones: regresaron ${career.loanedOut.length} jugador(es) que estaban a préstamo.`
    );
    career.loanedOut = [];
  }

  userClub.lineup = autoPickLineup(userClub.players, userClub.tactics.formation);
  userClub.ratings = calculateClubRatings(userClub);
}

export function maybeGenerateIncomingOffers(career, isWindowOpen) {
  if (!career) return;
  if (!Array.isArray(career.incomingOffers)) career.incomingOffers = [];

  const round = career.currentRound || 0;
  career.incomingOffers = career.incomingOffers.filter((o) => o.expiresRound > round);

  if (!isWindowOpen || career.incomingOffers.length >= 3) return;
  if (Math.random() > 0.45) return;

  const userClub = getUserClubFromCareer(career);
  if (!userClub || userClub.players.length <= 16) return;

  const gkCount = userClub.players.filter((p) => p.pos === 'GK').length;
  const alreadyOfferedIds = new Set(career.incomingOffers.map((o) => o.playerId));
  const candidates = userClub.players.filter((p) => {
    if (alreadyOfferedIds.has(p.id)) return false;
    if (p.loanInfo?.isLoanIn) return false;
    if (p.pos === 'GK' && gkCount <= 1) return false;
    return p.ovr >= (userClub.baseOvr || 68) - 4;
  });
  if (candidates.length === 0) return;

  candidates.sort((a, b) => b.value - a.value);
  const pool = candidates.slice(0, Math.min(8, candidates.length));
  const target = pool[Math.floor(Math.random() * pool.length)];

  // Elegir comprador local o internacional
  let buyerMeta = null;
  const localBuyers = [...(career.tier1?.clubs || []), ...(career.tier2?.clubs || [])].filter(
    (c) => c.id !== userClub.id && (c.budget || 0) >= target.value * 0.9
  );
  if (localBuyers.length > 0 && Math.random() < 0.35) {
    const b = localBuyers[Math.floor(Math.random() * localBuyers.length)];
    buyerMeta = {
      buyerClubId: b.id,
      buyerClubName: b.name,
      buyerClubShort: b.shortName,
      buyerCountryCode: career.countryCode,
      buyerCountryFlag: career.countryFlag,
      isLocal: true,
    };
  } else {
    const wb = pickRandomWorldBuyer(career, career.countryCode);
    if (wb) {
      buyerMeta = {
        buyerClubId: wb.clubId,
        buyerClubName: wb.clubName,
        buyerClubShort: wb.clubShort,
        buyerCountryCode: wb.countryCode,
        buyerCountryFlag: wb.countryFlag,
        isLocal: false,
      };
    }
  }
  if (!buyerMeta) return;

  const offerFee = Math.max(0.3, Math.round(target.value * (0.96 + Math.random() * 0.16) * 10) / 10);
  const maxWillingFee = Math.max(
    offerFee,
    Math.round(target.value * (1.16 + Math.random() * 0.16) * 10) / 10
  );

  career.incomingOffers.unshift({
    id: `inc-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    playerId: target.id,
    playerName: target.name,
    playerPos: target.pos,
    playerRole: target.role || target.pos,
    playerOvr: target.ovr,
    playerAge: target.age,
    playerValue: target.value,
    ...buyerMeta,
    offerFee,
    maxWillingFee,
    counterAttempts: 0,
    expiresRound: round + 3,
  });

  pushNews(
    career,
    `Oferta recibida: ${buyerMeta.buyerClubName} ofertó €${offerFee.toFixed(1)}M por ${target.name}.`
  );
}

export function respondIncomingOffer(career, offerId, { action, counterAmount = 0 }) {
  if (!career || !Array.isArray(career.incomingOffers)) {
    return { ok: false, error: 'No hay ofertas disponibles.' };
  }
  const idx = career.incomingOffers.findIndex((o) => o.id === offerId);
  if (idx === -1) return { ok: false, error: 'La oferta ya expiró o fue respondida.' };

  const offer = career.incomingOffers[idx];
  const userClub = getUserClubFromCareer(career);
  if (!userClub) return { ok: false, error: 'Club no encontrado.' };

  if (action === 'reject') {
    career.incomingOffers.splice(idx, 1);
    return { ok: true, status: 'rejected', message: `Rechazaste la oferta por ${offer.playerName}.` };
  }

  const executeSale = (finalFee) => {
    if (userClub.players.length <= 15) {
      return { ok: false, error: 'Necesitás al menos 15 jugadores para poder vender.' };
    }
    const pIdx = userClub.players.findIndex((p) => p.id === offer.playerId);
    if (pIdx === -1) {
      career.incomingOffers.splice(idx, 1);
      return { ok: false, error: 'Ese jugador ya no está en tu plantel.' };
    }
    const player = userClub.players[pIdx];
    const gkCount = userClub.players.filter((p) => p.pos === 'GK').length;
    if (player.pos === 'GK' && gkCount <= 1) {
      return { ok: false, error: 'No podés vender a tu único arquero.' };
    }

    userClub.players.splice(pIdx, 1);
    userClub.budget = Math.round((userClub.budget + finalFee) * 10) / 10;
    userClub.lineup = autoPickLineup(userClub.players, userClub.tactics.formation);
    userClub.ratings = calculateClubRatings(userClub);

    if (offer.isLocal && offer.buyerClubId) {
      const localBuyer = [...(career.tier1?.clubs || []), ...(career.tier2?.clubs || [])].find(
        (c) => c.id === offer.buyerClubId
      );
      if (localBuyer) {
        localBuyer.budget = Math.max(0, Math.round((localBuyer.budget - finalFee) * 10) / 10);
        localBuyer.players.push({
          ...player,
          id: `${localBuyer.id}-tr-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          stamina: 100,
          morale: 84,
          yellowCards: 0,
          suspendedRounds: 0,
          injuredRounds: 0,
          seasonStats: { apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, cleanSheets: 0, ratingSum: 0 },
        });
        localBuyer.lineup = autoPickLineup(localBuyer.players, localBuyer.tactics.formation);
        localBuyer.ratings = calculateClubRatings(localBuyer);
      }
    }

    career.incomingOffers.splice(idx, 1);
    recordFinanceEntry(career, `Venta de ${player.name} a ${offer.buyerClubName}`, finalFee);
    recordTransfer(
      career,
      createTransferRecord({
        seasonYear: career.seasonYear || 2026,
        round: (career.currentRound || 0) + 1,
        playerName: player.name,
        playerPos: player.pos,
        playerRole: player.role || player.pos,
        playerOvr: player.ovr,
        playerAge: player.age,
        fromClubId: userClub.id,
        fromClubName: userClub.name,
        fromClubShort: userClub.shortName,
        fromCountryCode: career.countryCode,
        fromCountryFlag: career.countryFlag,
        toClubId: offer.buyerClubId,
        toClubName: offer.buyerClubName,
        toClubShort: offer.buyerClubShort,
        toCountryCode: offer.buyerCountryCode,
        toCountryFlag: offer.buyerCountryFlag,
        fee: finalFee,
        isUserInvolved: true,
        type: 'user_sell',
      })
    );
    pushNews(
      career,
      `Venta acordada: ${userClub.name} vendió a ${player.name} a ${offer.buyerClubName} por €${finalFee.toFixed(1)}M.`
    );
    return {
      ok: true,
      status: 'accepted',
      message: `Vendiste a ${player.name} a ${offer.buyerClubName} por €${finalFee.toFixed(1)}M.`,
    };
  };

  if (action === 'accept') {
    return executeSale(offer.offerFee);
  }

  if (action === 'counter') {
    const ask = Math.round(Number(counterAmount) * 10) / 10;
    if (!Number.isFinite(ask) || ask <= 0) {
      return { ok: false, error: 'Ingresá una contraoferta válida.' };
    }
    if (ask <= offer.maxWillingFee) {
      return executeSale(ask);
    }
    if (ask <= offer.maxWillingFee * 1.12 && (offer.counterAttempts || 0) < 2) {
      offer.counterAttempts = (offer.counterAttempts || 0) + 1;
      offer.offerFee = offer.maxWillingFee;
      return {
        ok: true,
        status: 'countered',
        message: `${offer.buyerClubName} se estiró hasta €${offer.maxWillingFee.toFixed(1)}M como última oferta.`,
      };
    }
    career.incomingOffers.splice(idx, 1);
    return {
      ok: true,
      status: 'walked_away',
      message: `${offer.buyerClubName} consideró excesiva la contraoferta y retiró la propuesta.`,
    };
  }

  return { ok: false, error: 'Acción inválida.' };
}

// ==========================================
// 6. PRENSA RICA Y RETROCOMPATIBILIDAD
// ==========================================

export function generateRoundPressNews(
  career,
  { userMatch = null, userClub = null, opponentClub = null, derbyInfo = null }
) {
  if (!career || !userClub) return;

  if (userMatch && opponentClub) {
    const isHome = userMatch.home?.id === userClub.id || userMatch.homeId === userClub.id;
    const gf = isHome ? userMatch.homeGoals : userMatch.awayGoals;
    const ga = isHome ? userMatch.awayGoals : userMatch.homeGoals;

    if (derbyInfo?.isDerby) {
      if (gf > ga) {
        pushNews(
          career,
          `¡Festejo en el ${derbyInfo.label}! ${userClub.name} venció ${gf}-${ga} a ${opponentClub.name}.`
        );
      } else if (gf < ga) {
        pushNews(
          career,
          `Golpe en el ${derbyInfo.label}: ${opponentClub.name} superó ${ga}-${gf} a ${userClub.name}.`
        );
      } else {
        pushNews(
          career,
          `Empate vibrante ${gf}-${ga} en el ${derbyInfo.label} entre ${userClub.name} y ${opponentClub.name}.`
        );
      }
    }

    const sidePlayers = isHome
      ? [...(userMatch.home?.starters || []), ...(userMatch.home?.subbedOut || [])]
      : [...(userMatch.away?.starters || []), ...(userMatch.away?.subbedOut || [])];
    const star = [...sidePlayers].sort((a, b) => (b.liveRating || 0) - (a.liveRating || 0))[0];
    if (star && (star.liveRating || 0) >= 8.2) {
      pushNews(
        career,
        `Figura de la fecha: ${star.name} brilló con calificación ${star.liveRating.toFixed(1)} ante ${opponentClub.shortName}.`
      );
    }
  }

  if ((career.board?.streakWins || 0) >= 4) {
    pushNews(
      career,
      `Racha imparable: ${userClub.name} suma ${career.board.streakWins} victorias consecutivas.`
    );
  } else if ((career.board?.streakUnbeaten || 0) >= 6 && (career.board?.streakWins || 0) < 4) {
    pushNews(
      career,
      `Solidez total: el equipo de ${career.managerName} lleva ${career.board.streakUnbeaten} partidos sin perder.`
    );
  }

  // Previa si el próximo partido es clásico
  const div = career.userTier === 1 ? career.tier1 : career.tier2;
  const nextRound = div?.fixtures?.[career.currentRound];
  const nextFixture = nextRound?.find(
    (m) => !m.played && (m.homeId === userClub.id || m.awayId === userClub.id)
  );
  if (nextFixture) {
    const hClub = div.clubs.find((c) => c.id === nextFixture.homeId);
    const aClub = div.clubs.find((c) => c.id === nextFixture.awayId);
    const nextDerby = getMatchDerbyInfo(career.countryCode, hClub, aClub);
    if (nextDerby?.isHistorical) {
      pushNews(
        career,
        `Previa caliente: la próxima fecha se juega el ${nextDerby.label} (${hClub.shortName} vs ${aClub.shortName}).`
      );
    }
  }
}

export function ensureCareerExtras(career) {
  if (!career) return career;
  if (!career.training || !TRAINING_MODES[career.training]) {
    career.training = 'balanced';
  }
  if (!Array.isArray(career.youthAcademy)) {
    career.youthAcademy = generateYouthBatch(career, 5);
  }
  if (typeof career.youthLastScoutRound !== 'number') {
    career.youthLastScoutRound = -10;
  }
  if (!career.finances) {
    career.finances = { sponsorId: null, ledger: [], lastRoundBreakdown: null };
  }
  if (!Array.isArray(career.finances.ledger)) {
    career.finances.ledger = [];
  }
  if (!career.board) {
    career.board = {
      confidence: 65,
      status: 'Stable',
      fired: false,
      streakWins: 0,
      streakUnbeaten: 0,
      streakLosses: 0,
      jobOffers: [],
    };
  }
  if (!Array.isArray(career.incomingOffers)) {
    career.incomingOffers = [];
  }
  if (!Array.isArray(career.freeAgents) || career.freeAgents.length === 0) {
    career.freeAgents = generateFreeAgentsPool(career, 24);
  }
  if (!Array.isArray(career.loanedOut)) {
    career.loanedOut = [];
  }
  return career;
}
