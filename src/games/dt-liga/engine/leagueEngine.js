import { generateRoundRobin } from './fixtureGenerator.js';
import {
  applyMatchResultToDivision,
  simulateInstantMatch,
} from './matchEngine.js';
import {
  autoPickLineup,
  calculateClubRatings,
  clamp,
  estimatePlayerValue,
  estimatePlayerWage,
  generateYouthOrFillPlayer,
} from './squadBuilder.js';
import {
  REGION_META,
  createSeasonCups,
  createWorldCups,
  ensureCareerWorldCups,
  finishRemainingCups,
  simulateDueCupRounds,
} from './cupEngine.js';
import {
  createTransferRecord,
  createWorldState,
  ensureCareerWorld,
  finishWorldLeaguesSeason,
  getWorldLeagueStandings,
  pickRandomWorldBuyer,
  recordTransfer,
  simulateAiTransfersForRound,
  startNextWorldSeason,
  syncWorldClubAfterUserBuy,
  syncWorldLeaguesToCareerProgress,
} from './worldEngine.js';
import {
  applyRoundFinances,
  applyWeeklyTraining,
  ensureCareerExtras,
  generateFreeAgentsPool,
  generateJobOffers,
  generateRoundPressNews,
  generateYouthBatch,
  getMatchDerbyInfo,
  getSponsorOffers,
  maybeGenerateIncomingOffers,
  processSeasonLoansReturn,
  recordFinanceEntry,
  updateBoardConfidenceAfterMatch,
} from './careerExtrasEngine.js';

export { ensureCareerExtras, ensureCareerWorld };

export function computeStandings(clubs, fixtures) {
  const table = new Map();
  for (const club of clubs) {
    table.set(club.id, {
      clubId: club.id,
      name: club.name,
      shortName: club.shortName,
      logo: club.logo || null,
      colors: club.colors,
      ovr: club.ratings?.overall || club.baseOvr || 70,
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

  for (const roundMatches of fixtures) {
    for (const m of roundMatches) {
      if (!m.played) continue;
      const home = table.get(m.homeId);
      const away = table.get(m.awayId);
      if (!home || !away) continue;

      home.played += 1;
      away.played += 1;
      home.gf += m.homeGoals;
      home.ga += m.awayGoals;
      away.gf += m.awayGoals;
      away.ga += m.homeGoals;

      if (m.homeGoals > m.awayGoals) {
        home.won += 1;
        home.pts += 3;
        home.form.push('G');
        away.lost += 1;
        away.form.push('P');
      } else if (m.homeGoals < m.awayGoals) {
        away.won += 1;
        away.pts += 3;
        away.form.push('G');
        home.lost += 1;
        home.form.push('P');
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.pts += 1;
        away.pts += 1;
        home.form.push('E');
        away.form.push('E');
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

export function computeLeaders(clubs) {
  const all = [];
  for (const club of clubs) {
    for (const p of club.players) {
      if (p.seasonStats.apps > 0) {
        all.push({
          playerId: p.id,
          name: p.name,
          pos: p.pos,
          ovr: p.ovr,
          clubId: club.id,
          clubName: club.name,
          clubShort: club.shortName,
          clubColors: club.colors,
          apps: p.seasonStats.apps,
          goals: p.seasonStats.goals,
          assists: p.seasonStats.assists,
          avgRating:
            Math.round((p.seasonStats.ratingSum / Math.max(1, p.seasonStats.apps)) * 10) / 10,
        });
      }
    }
  }

  return {
    scorers: [...all]
      .filter((p) => p.goals > 0)
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.apps - b.apps)
      .slice(0, 15),
    assisters: [...all]
      .filter((p) => p.assists > 0)
      .sort((a, b) => b.assists - a.assists || b.goals - a.goals || a.apps - b.apps)
      .slice(0, 15),
    ratings: [...all]
      .sort((a, b) => b.avgRating - a.avgRating || b.goals - a.goals)
      .slice(0, 15),
  };
}

export function getDivisionByTier(career, tier) {
  return tier === 1 ? career.tier1 : career.tier2;
}

export function computeBoardObjective(division, clubId) {
  const sorted = [...division.clubs].sort(
    (a, b) => (b.ratings?.overall || b.baseOvr) - (a.ratings?.overall || a.baseOvr)
  );
  const rank = sorted.findIndex((c) => c.id === clubId) + 1;
  const total = sorted.length;

  if (division.tier === 1) {
    if (rank <= 2) return { targetPos: 1, label: 'Salir Campeón' };
    if (rank <= Math.max(4, Math.ceil(total * 0.35))) {
      return { targetPos: division.continentalSpots || 4, label: `Clasificar a Copas (Top ${division.continentalSpots || 4})` };
    }
    if (rank <= Math.ceil(total * 0.7)) {
      const mid = Math.ceil(total * 0.65);
      return { targetPos: mid, label: `Terminar en Top ${mid}` };
    }
    const safe = total - (division.relegationDirect || 2);
    return { targetPos: safe, label: `Mantener la categoría (Top ${safe})` };
  }

  // Segunda división
  if (rank <= 2) return { targetPos: 1, label: 'Ascender directo a Primera' };
  const playoffEnd = (division.promotionDirect || 1) + (division.promotionPlayoff || 4);
  if (rank <= playoffEnd) {
    return { targetPos: playoffEnd, label: `Entrar al Reducido de Ascenso (Top ${playoffEnd})` };
  }
  const mid = Math.ceil(total * 0.75);
  return { targetPos: mid, label: `Campaña sólida (Top ${mid})` };
}

export function createCareerState({
  countryData,
  tier,
  clubId,
  managerName = 'DT',
  doubleLeg = true,
  openMarket = false,
  startYear = 2026,
  continentClubsPool = [],
  allCountriesData = [],
}) {
  const tier1 = {
    ...countryData.tier1,
    fixtures: generateRoundRobin(
      countryData.tier1.clubs.map((c) => c.id),
      { doubleLeg, seed: `${countryData.code}-t1-${startYear}` }
    ),
  };
  const tier2 = {
    ...countryData.tier2,
    fixtures: generateRoundRobin(
      countryData.tier2.clubs.map((c) => c.id),
      { doubleLeg, seed: `${countryData.code}-t2-${startYear}` }
    ),
  };

  const userDiv = tier === 1 ? tier1 : tier2;
  const objective = computeBoardObjective(userDiv, clubId);
  const club = userDiv.clubs.find((c) => c.id === clubId);

  const career = {
    id: `career-${countryData.code}-${clubId}-${Date.now()}`,
    managerName: managerName.trim() || 'DT',
    countryCode: countryData.code,
    countryName: countryData.name,
    countryFlag: countryData.flag,
    continent: countryData.continent,
    seasonYear: startYear,
    seasonNumber: 1,
    doubleLeg,
    openMarket,
    userTier: tier,
    userClubId: clubId,
    currentRound: 0,
    tier1,
    tier2,
    objective,
    trophies: {
      league: 0,
      tier2: 0,
      nationalCup: 0,
      continentalMain: 0,
      continentalSecondary: 0,
      continentalTertiary: 0,
    },
    cups: null,
    worldCups: null,
    world: null,
    transfers: [],
    playoff: null,
    seasonSummary: null,
    history: [],
    news: [
      `La dirigencia de ${club?.name || 'tu club'} anunció a ${managerName || 'DT'} como nuevo técnico. Objetivo: ${objective.label}.`,
    ],
    updatedAt: Date.now(),
  };

  career.cups = createSeasonCups({ career, continentClubsPool, allCountriesData });
  if (allCountriesData.length > 0) {
    career.world = createWorldState({
      allCountriesData,
      excludeCountryCode: countryData.code,
      doubleLeg,
      seasonYear: startYear,
    });
    career.worldCups = createWorldCups({ career, allCountriesData });
    simulateAiTransfersForRound(career, { intensity: 'preseason', isWindowOpen: true });
  }
  ensureCareerExtras(career);
  return career;
}

export function ensureCareerCups(career, continentClubsPool = [], allCountriesData = []) {
  if (!career) return career;
  if (!career.trophies) {
    career.trophies = {
      league: 0,
      tier2: 0,
      nationalCup: 0,
      continentalMain: 0,
      continentalSecondary: 0,
      continentalTertiary: 0,
    };
  } else if (typeof career.trophies.continentalTertiary !== 'number') {
    career.trophies.continentalTertiary = 0;
  }
  if (!career.cups) {
    career.cups = createSeasonCups({ career, continentClubsPool, allCountriesData });
  }
  ensureCareerWorldCups(career, allCountriesData);
  return career;
}

export function isTransferWindowOpen(career) {
  if (career.openMarket) return true;
  const userDiv = getDivisionByTier(career, career.userTier);
  const totalRounds = userDiv.fixtures.length;
  const r = career.currentRound;
  if (r < 3) return true;
  const midStart = Math.floor(totalRounds / 2) - 1;
  const midEnd = midStart + 3;
  return r >= midStart && r <= midEnd;
}

export function evaluateTransferOffer({ player, offerAmount, buyerBudget }) {
  if (offerAmount > buyerBudget) {
    return { status: 'insufficient_funds', message: 'Tu presupuesto no alcanza para esa oferta.' };
  }
  const fairValue = player.value;
  const ratio = offerAmount / Math.max(0.2, fairValue);
  const minAccept = player.ovr >= 82 ? 1.12 : player.pot - player.ovr >= 6 ? 1.1 : 1.02;

  if (ratio >= minAccept) {
    return {
      status: 'accepted',
      fee: Math.round(offerAmount * 10) / 10,
      message: `El club aceptó €${(Math.round(offerAmount * 10) / 10).toFixed(1)}M por ${player.name}.`,
    };
  }
  if (ratio >= 0.85) {
    const counter = Math.round(fairValue * (minAccept + 0.04) * 10) / 10;
    return {
      status: 'counter',
      counterFee: counter,
      message: `El club rechazó €${offerAmount.toFixed(1)}M y pide €${counter.toFixed(1)}M.`,
    };
  }
  return {
    status: 'rejected',
    message: `Oferta demasiado baja. El club tasa a ${player.name} cerca de €${(fairValue * minAccept).toFixed(1)}M.`,
  };
}

export function applyBuyTransfer(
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

  buyer.budget = Math.round((buyer.budget - fee) * 10) / 10;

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

  const incoming = {
    ...player,
    id: `${buyer.id}-tr-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    stamina: 100,
    morale: 84,
    yellowCards: 0,
    suspendedRounds: 0,
    injuredRounds: 0,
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
      fromClubName:
        resolvedSeller?.name || sellerClubName || sellerCountryName || 'Exterior',
      fromClubShort:
        resolvedSeller?.shortName ||
        sellerClubShort ||
        (sellerClubName ? sellerClubName.slice(0, 3).toUpperCase() : 'EXT'),
      fromCountryCode: resolvedSeller ? career.countryCode : sellerCountryCode || '',
      fromCountryFlag: resolvedSeller ? career.countryFlag : sellerCountryFlag || '',
      toClubId: buyer.id,
      toClubName: buyer.name,
      toClubShort: buyer.shortName,
      toCountryCode: career.countryCode || '',
      toCountryFlag: career.countryFlag || '',
      fee,
      isUserInvolved: buyer.id === career.userClubId || resolvedSeller?.id === career.userClubId,
      type: 'user_buy',
    })
  );

  const originText = sellerCountryName ? ` (${sellerCountryName})` : '';
  career.news.unshift(
    `Fichaje: ${buyer.name} incorporó a ${player.name} (${player.ovr} OVR)${originText} por €${fee.toFixed(1)}M.`
  );
  career.news = career.news.slice(0, 18);
  return true;
}

export function generateSellOffer(player) {
  const mult = player.age <= 24 ? 1.08 : player.age >= 32 ? 0.85 : 0.98;
  return Math.max(0.2, Math.round(player.value * mult * 10) / 10);
}

export function applySellTransfer(career, { clubId, playerId, fee }) {
  const allClubs = [...career.tier1.clubs, ...career.tier2.clubs];
  const club = allClubs.find((c) => c.id === clubId);
  if (!club) return { ok: false, error: 'Club no encontrado.' };
  if (club.players.length <= 15) {
    return { ok: false, error: 'Necesitás al menos 15 jugadores en el plantel para poder vender.' };
  }
  const idx = club.players.findIndex((p) => p.id === playerId);
  if (idx === -1) return { ok: false, error: 'Jugador no encontrado.' };

  const target = club.players[idx];
  const gkCount = club.players.filter((p) => p.pos === 'GK').length;
  if (target.pos === 'GK' && gkCount <= 1) {
    return { ok: false, error: 'No podés vender a tu único arquero.' };
  }

  club.players.splice(idx, 1);
  club.budget = Math.round((club.budget + fee) * 10) / 10;
  club.lineup = autoPickLineup(club.players, club.tactics.formation);
  club.ratings = calculateClubRatings(club);

  const worldBuyer = pickRandomWorldBuyer(career, career.countryCode);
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
      fromClubId: club.id,
      fromClubName: club.name,
      fromClubShort: club.shortName,
      fromCountryCode: career.countryCode || '',
      fromCountryFlag: career.countryFlag || '',
      toClubId: worldBuyer?.clubId || null,
      toClubName: worldBuyer?.clubName || 'Club Exterior',
      toClubShort: worldBuyer?.clubShort || 'EXT',
      toCountryCode: worldBuyer?.countryCode || '',
      toCountryFlag: worldBuyer?.countryFlag || '',
      fee,
      isUserInvolved: club.id === career.userClubId,
      type: 'user_sell',
    })
  );

  career.news.unshift(
    `Venta: ${club.name} transfirió a ${target.name} ${worldBuyer ? `a ${worldBuyer.clubName} ` : ''}por €${fee.toFixed(1)}M.`
  );
  career.news = career.news.slice(0, 18);
  return { ok: true };
}

export function simulateDivisionRound(
  division,
  roundIdx,
  skipFixtureId = null,
  precomputedMatchesMap = null
) {
  const roundMatches = division.fixtures[roundIdx];
  if (!roundMatches) return [];
  const results = [];

  for (const fixture of roundMatches) {
    if (fixture.played || fixture.id === skipFixtureId) continue;
    const precomputed = precomputedMatchesMap?.get(fixture.id);
    if (precomputed) {
      applyMatchResultToDivision(division, fixture.id, precomputed);
      results.push({ fixtureId: fixture.id, match: precomputed });
      continue;
    }
    const home = division.clubs.find((c) => c.id === fixture.homeId);
    const away = division.clubs.find((c) => c.id === fixture.awayId);
    if (!home || !away) continue;
    const match = simulateInstantMatch(fixture, home, away, { isKnockout: false });
    applyMatchResultToDivision(division, fixture.id, match);
    results.push({ fixtureId: fixture.id, match });
  }
  return results;
}

export function simulateBackgroundMatchesForRound(
  career,
  skipMatchId = null,
  options = {}
) {
  ensureCareerExtras(career);
  const { precomputedUserDivMatches = null, userMatch = null } = options;
  const userDiv = getDivisionByTier(career, career.userTier);
  const otherDiv = getDivisionByTier(career, career.userTier === 1 ? 2 : 1);
  const r = career.currentRound;

  const roundSimResults = simulateDivisionRound(
    userDiv,
    r,
    skipMatchId,
    precomputedUserDivMatches
  );
  if (otherDiv.fixtures[r]) {
    simulateDivisionRound(otherDiv, r, null);
  }
  career.currentRound += 1;

  // Entrenamiento, finanzas, directiva y prensa para la fecha del usuario
  const userFixture = (userDiv.fixtures[r] || []).find(
    (m) => m.homeId === career.userClubId || m.awayId === career.userClubId
  );
  const userClub = userDiv.clubs.find((c) => c.id === career.userClubId);

  if (userFixture && userClub) {
    const isHome = userFixture.homeId === userClub.id;
    const oppId = isHome ? userFixture.awayId : userFixture.homeId;
    const opponentClub = userDiv.clubs.find((c) => c.id === oppId) || null;
    const gf = isHome ? userFixture.homeGoals : userFixture.awayGoals;
    const ga = isHome ? userFixture.awayGoals : userFixture.homeGoals;
    const won = gf > ga;
    const drew = gf === ga;
    const standings = computeStandings(userDiv.clubs, userDiv.fixtures);
    const derbyInfo = getMatchDerbyInfo(
      career.countryCode,
      isHome ? userClub : opponentClub,
      isHome ? opponentClub : userClub,
      standings
    );

    applyWeeklyTraining(career);
    applyRoundFinances(career, {
      isHome,
      won,
      drew,
      isDerby: Boolean(derbyInfo?.isDerby),
      isCup: false,
    });
    updateBoardConfidenceAfterMatch(career, {
      won,
      drew,
      isDerby: Boolean(derbyInfo?.isDerby),
      isCup: false,
      standings,
    });

    const simEntry = roundSimResults.find((x) => x.fixtureId === userFixture.id);
    generateRoundPressNews(career, {
      userMatch: userMatch || simEntry?.match || userFixture,
      userClub,
      opponentClub,
      derbyInfo,
    });
  }

  simulateDueCupRounds(career);
  syncWorldLeaguesToCareerProgress(career);
  const windowOpen = isTransferWindowOpen(career);
  simulateAiTransfersForRound(career, { isWindowOpen: windowOpen });
  maybeGenerateIncomingOffers(career, windowOpen);
}

export function canStartPlayoff(career) {
  const userDiv = getDivisionByTier(career, career.userTier);
  if (career.currentRound < userDiv.fixtures.length) return false;
  // Completar fechas pendientes de la otra división si tenía más equipos
  const otherDiv = getDivisionByTier(career, career.userTier === 1 ? 2 : 1);
  for (let r = 0; r < otherDiv.fixtures.length; r += 1) {
    simulateDivisionRound(otherDiv, r, null);
  }
  return true;
}

export function createPromotionPlayoff(career) {
  const t2Standings = computeStandings(career.tier2.clubs, career.tier2.fixtures);
  const directCount = career.tier2.promotionDirect || 1;
  const playoffCount = career.tier2.promotionPlayoff || 4;
  const qualifiers = t2Standings.slice(directCount, directCount + playoffCount);

  if (qualifiers.length < 4) {
    return null;
  }

  return {
    stage: 'semis', // 'semis' | 'final' | 'done'
    semis: [
      {
        id: 'po-sf1',
        round: 1,
        homeId: qualifiers[0].clubId,
        awayId: qualifiers[3].clubId,
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      },
      {
        id: 'po-sf2',
        round: 1,
        homeId: qualifiers[1].clubId,
        awayId: qualifiers[2].clubId,
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      },
    ],
    final: null,
    winnerId: null,
  };
}

function getPlayoffWinnerId(match) {
  if (!match || !match.played) return null;
  if (match.homeGoals > match.awayGoals) return match.homeId;
  if (match.awayGoals > match.homeGoals) return match.awayId;
  if (match.penalties) {
    return match.penalties.home > match.penalties.away ? match.homeId : match.awayId;
  }
  return match.homeId;
}

export function simulatePlayoffStage(career, overrideMatchResult = null) {
  if (!career.playoff) return;
  const t2Clubs = career.tier2.clubs;

  if (career.playoff.stage === 'semis') {
    for (const sf of career.playoff.semis) {
      if (sf.played) continue;
      if (overrideMatchResult && overrideMatchResult.fixtureId === sf.id) {
        sf.played = true;
        sf.homeGoals = overrideMatchResult.homeGoals;
        sf.awayGoals = overrideMatchResult.awayGoals;
        sf.penalties = overrideMatchResult.penalties || null;
      } else {
        const home = t2Clubs.find((c) => c.id === sf.homeId);
        const away = t2Clubs.find((c) => c.id === sf.awayId);
        if (home && away) {
          const res = simulateInstantMatch(sf, home, away, { isKnockout: true });
          sf.played = true;
          sf.homeGoals = res.homeGoals;
          sf.awayGoals = res.awayGoals;
          sf.penalties = res.penalties || null;
        }
      }
    }

    const w1 = getPlayoffWinnerId(career.playoff.semis[0]);
    const w2 = getPlayoffWinnerId(career.playoff.semis[1]);
    if (w1 && w2) {
      career.playoff.stage = 'final';
      career.playoff.final = {
        id: 'po-final',
        round: 2,
        homeId: w1,
        awayId: w2,
        played: false,
        homeGoals: null,
        awayGoals: null,
        penalties: null,
      };
    }
    return;
  }

  if (career.playoff.stage === 'final' && career.playoff.final && !career.playoff.final.played) {
    const f = career.playoff.final;
    if (overrideMatchResult && overrideMatchResult.fixtureId === f.id) {
      f.played = true;
      f.homeGoals = overrideMatchResult.homeGoals;
      f.awayGoals = overrideMatchResult.awayGoals;
      f.penalties = overrideMatchResult.penalties || null;
    } else {
      const home = t2Clubs.find((c) => c.id === f.homeId);
      const away = t2Clubs.find((c) => c.id === f.awayId);
      if (home && away) {
        const res = simulateInstantMatch(f, home, away, { isKnockout: true });
        f.played = true;
        f.homeGoals = res.homeGoals;
        f.awayGoals = res.awayGoals;
        f.penalties = res.penalties || null;
      }
    }
    career.playoff.winnerId = getPlayoffWinnerId(f);
    career.playoff.stage = 'done';
  }
}

export function resolveEndOfSeason(career) {
  finishRemainingCups(career);
  finishWorldLeaguesSeason(career);
  const t1Table = computeStandings(career.tier1.clubs, career.tier1.fixtures);
  const t2Table = computeStandings(career.tier2.clubs, career.tier2.fixtures);
  const t1Leaders = computeLeaders(career.tier1.clubs);
  const t2Leaders = computeLeaders(career.tier2.clubs);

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
  if (!career.seasonSummary) {
    if (t1Table[0]?.clubId === career.userClubId) career.trophies.league += 1;
    if (t2Table[0]?.clubId === career.userClubId) career.trophies.tier2 += 1;
  }

  const directPromotedCount = career.tier2.promotionDirect || 1;
  const directPromotedIds = t2Table.slice(0, directPromotedCount).map((r) => r.clubId);
  const playoffWinnerId = career.playoff?.winnerId || null;
  const promotedIds = playoffWinnerId
    ? [...directPromotedIds, playoffWinnerId]
    : directPromotedIds;

  const relegationCount = Math.min(
    promotedIds.length,
    career.tier1.relegationDirect || promotedIds.length
  );
  const relegatedIds = t1Table.slice(-relegationCount).map((r) => r.clubId);

  const userTable = career.userTier === 1 ? t1Table : t2Table;
  const userRow = userTable.find((r) => r.clubId === career.userClubId);
  const userPos = userRow?.pos || userTable.length;
  const objectiveMet = userPos <= (career.objective?.targetPos || userTable.length);

  const prizeBase = career.userTier === 1 ? 18 : 6;
  const posBonus = Math.max(1, userTable.length - userPos + 1) * (career.userTier === 1 ? 1.4 : 0.6);
  const objBonus = objectiveMet ? (career.userTier === 1 ? 6 : 2.5) : 0;
  let sponsorBonus = 0;
  if (objectiveMet && career.finances?.sponsorId) {
    const sp = getSponsorOffers(career).find((o) => o.id === career.finances.sponsorId);
    sponsorBonus = sp?.objectiveBonus || 0;
  }
  const prizeMoney = Math.round((prizeBase + posBonus + objBonus + sponsorBonus) * 10) / 10;
  const jobOffers = generateJobOffers(career, { reason: 'season_end' });
  if (career.board) {
    career.board.jobOffers = jobOffers;
  }

  const summary = {
    seasonYear: career.seasonYear,
    seasonNumber: career.seasonNumber,
    t1Champion: t1Table[0],
    t2Champion: t2Table[0],
    t1TopScorer: t1Leaders.scorers[0] || null,
    t2TopScorer: t2Leaders.scorers[0] || null,
    promotedClubs: promotedIds
      .map((id) => career.tier2.clubs.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => ({ id: c.id, name: c.name, shortName: c.shortName })),
    relegatedClubs: relegatedIds
      .map((id) => career.tier1.clubs.find((c) => c.id === id))
      .filter(Boolean)
      .map((c) => ({ id: c.id, name: c.name, shortName: c.shortName })),
    promotedIds,
    relegatedIds,
    userPos,
    userPoints: userRow?.pts || 0,
    objectiveMet,
    prizeMoney,
    sponsorBonus,
    jobOffers,
    cupChampions: {
      national: career.cups?.national
        ? { name: career.cups.national.name, champion: career.cups.national.championName }
        : null,
      continentalMain: career.cups?.continentalMain
        ? { name: career.cups.continentalMain.name, champion: career.cups.continentalMain.championName }
        : null,
      continentalSecondary: career.cups?.continentalSecondary
        ? { name: career.cups.continentalSecondary.name, champion: career.cups.continentalSecondary.championName }
        : null,
      continentalTertiary: career.cups?.continentalTertiary
        ? { name: career.cups.continentalTertiary.name, champion: career.cups.continentalTertiary.championName }
        : null,
    },
    worldCupChampions: Object.entries(career.worldCups || {}).map(([key, wc]) => ({
      key,
      region: REGION_META[wc.region]?.shortLabel || wc.region?.toUpperCase() || 'INT',
      name: wc.name,
      champion: wc.championName,
    })),
  };

  career.seasonSummary = summary;
  return summary;
}

function progressPlayersBetweenSeasons(clubs, countryCode) {
  for (const club of clubs) {
    const retired = [];
    const surviving = [];

    for (const p of club.players) {
      const nextAge = p.age + 1;
      if (nextAge >= 38 && club.players.length - retired.length > 16) {
        retired.push(p);
        continue;
      }

      let nextOvr = p.ovr;
      if (nextAge <= 23 && p.ovr < p.pot) {
        const growth = 1 + Math.floor(Math.random() * 3);
        nextOvr = Math.min(p.pot, p.ovr + growth);
      } else if (nextAge >= 31) {
        const decline = nextAge >= 34 ? 2 : 1;
        nextOvr = Math.max(54, p.ovr - decline);
      }

      const nextValue = estimatePlayerValue(nextOvr, nextAge, p.pot);
      surviving.push({
        ...p,
        age: nextAge,
        ovr: nextOvr,
        value: nextValue,
        wage: estimatePlayerWage(nextValue),
        stamina: 100,
        morale: 76,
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
      });
    }

    // Reponer retiros con juveniles de cantera
    retired.forEach((ret, idx) => {
      surviving.push(
        generateYouthOrFillPlayer({
          countryCode,
          clubId: club.id,
          pos: ret.pos,
          targetOvr: club.baseOvr - 4,
          idx: surviving.length + idx + 10,
          isYouth: true,
        })
      );
    });

    club.players = surviving;
    club.lineup = autoPickLineup(club.players, club.tactics.formation);
    club.ratings = calculateClubRatings(club);
  }
}

export function startNextSeason(career, continentClubsPool = [], allCountriesData = []) {
  const summary = career.seasonSummary || resolveEndOfSeason(career);
  const { promotedIds, relegatedIds, prizeMoney } = summary;
  const prevT1Ranking = computeStandings(career.tier1.clubs, career.tier1.fixtures).map(
    (r) => r.clubId
  );
  const prevWorldRankings = {};
  for (const lg of Object.values(career.world?.leagues || {})) {
    prevWorldRankings[lg.countryCode] = getWorldLeagueStandings(lg).map((r) => r.clubId);
  }
  const prevCupChampions = {
    national: career.cups?.national?.championId || null,
    continentalMain: career.cups?.continentalMain?.championId || null,
    continentalSecondary: career.cups?.continentalSecondary?.championId || null,
    continentalTertiary: career.cups?.continentalTertiary?.championId || null,
  };

  career.history.push({
    seasonYear: career.seasonYear,
    t1Champion: summary.t1Champion?.name,
    t2Champion: summary.t2Champion?.name,
    userTier: career.userTier,
    userPos: summary.userPos,
    userPoints: summary.userPoints,
  });

  // Intercambiar clubes ascendidos y descendidos
  const stayingT1 = career.tier1.clubs.filter((c) => !relegatedIds.includes(c.id));
  const goingDown = career.tier1.clubs.filter((c) => relegatedIds.includes(c.id));
  const stayingT2 = career.tier2.clubs.filter((c) => !promotedIds.includes(c.id));
  const goingUp = career.tier2.clubs.filter((c) => promotedIds.includes(c.id));

  career.tier1.clubs = [...stayingT1, ...goingUp];
  career.tier2.clubs = [...stayingT2, ...goingDown];

  // Actualizar tier del usuario si ascendió o descendió
  if (promotedIds.includes(career.userClubId)) {
    career.userTier = 1;
  } else if (relegatedIds.includes(career.userClubId)) {
    career.userTier = 2;
  }

  // Premio económico al club del usuario y pequeño ajuste a IA
  const userClub = getDivisionByTier(career, career.userTier).clubs.find(
    (c) => c.id === career.userClubId
  );
  if (userClub) {
    userClub.budget = Math.round((userClub.budget + prizeMoney) * 10) / 10;
    recordFinanceEntry(career, `Premio fin de temporada ${career.seasonYear}`, prizeMoney);
  }

  processSeasonLoansReturn(career);
  progressPlayersBetweenSeasons(career.tier1.clubs, career.countryCode);
  progressPlayersBetweenSeasons(career.tier2.clubs, career.countryCode);

  career.seasonNumber += 1;
  career.seasonYear += 1;
  career.currentRound = 0;
  career.playoff = null;
  career.seasonSummary = null;
  career.incomingOffers = [];
  career.freeAgents = generateFreeAgentsPool(career, 24);
  career.youthAcademy = generateYouthBatch(career, 5);
  career.youthLastScoutRound = -10;
  if (career.finances) {
    career.finances.sponsorId = null;
    career.finances.lastRoundBreakdown = null;
  }
  if (career.board) {
    career.board.confidence = clamp((career.board.confidence || 65) + 8, 55, 85);
    career.board.fired = false;
    career.board.jobOffers = [];
  }
  startNextWorldSeason(career);

  career.tier1.fixtures = generateRoundRobin(
    career.tier1.clubs.map((c) => c.id),
    { doubleLeg: career.doubleLeg, seed: `${career.countryCode}-t1-${career.seasonYear}` }
  );
  career.tier2.fixtures = generateRoundRobin(
    career.tier2.clubs.map((c) => c.id),
    { doubleLeg: career.doubleLeg, seed: `${career.countryCode}-t2-${career.seasonYear}` }
  );

  const userDiv = getDivisionByTier(career, career.userTier);
  career.objective = computeBoardObjective(userDiv, career.userClubId);
  career.cups = createSeasonCups({
    career,
    continentClubsPool,
    allCountriesData,
    prevT1Ranking,
    prevWorldRankings,
    prevCupChampions,
  });
  career.worldCups = createWorldCups({
    career,
    allCountriesData,
    prevWorldRankings,
  });
  career.news.unshift(
    `Temporada ${career.seasonYear}: arranca una nueva campaña en ${userDiv.name}. Nuevo objetivo: ${career.objective.label}.`
  );
  career.news = career.news.slice(0, 30);
  career.updatedAt = Date.now();
  return career;
}
