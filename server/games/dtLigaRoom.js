import fs from 'node:fs';
import path from 'node:path';
import { FORMATIONS, MENTALITIES, PRESSING_STYLES } from '../../src/games/dt-liga/engine/constants.js';
import { generateRoundRobin } from '../../src/games/dt-liga/engine/fixtureGenerator.js';
import {
  applyBuyTransfer,
  applySellTransfer,
  computeLeaders,
  computeStandings,
  createPromotionPlayoff,
  evaluateTransferOffer,
  generateSellOffer,
  resolveEndOfSeason,
  simulateDivisionRound,
  simulatePlayoffStage,
  startNextSeason,
} from '../../src/games/dt-liga/engine/leagueEngine.js';
import {
  applyMatchResultToDivision,
  simulateInstantMatch,
} from '../../src/games/dt-liga/engine/matchEngine.js';
import {
  autoPickLineup,
  calculateClubRatings,
  normalizeCountryData,
} from '../../src/games/dt-liga/engine/squadBuilder.js';

function loadCountryFromDisk(countryCode) {
  const safeCode = String(countryCode || 'arg').replace(/[^a-z]/gi, '').toLowerCase();
  const candidates = [
    new URL(`../../public/data/futbol/countries/${safeCode}.json`, import.meta.url),
    path.resolve(process.cwd(), 'public', 'data', 'futbol', 'countries', `${safeCode}.json`),
  ];

  for (const target of candidates) {
    try {
      if (fs.existsSync(target)) {
        const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
        return normalizeCountryData(raw);
      }
    } catch {
      // Probar siguiente ruta candidata
    }
  }

  throw new Error(`No se encontraron los datos de la liga "${safeCode}".`);
}

function getActiveDivision(gs) {
  return gs.tier === 1 ? gs.tier1 : gs.tier2;
}

function runOnlineRound(gs) {
  const div = getActiveDivision(gs);
  const otherDiv = gs.tier === 1 ? gs.tier2 : gs.tier1;
  const r = gs.currentRound;
  const roundMatches = div.fixtures[r] || [];
  const summaryMatches = [];

  for (const fixture of roundMatches) {
    if (fixture.played) continue;
    const home = div.clubs.find((c) => c.id === fixture.homeId);
    const away = div.clubs.find((c) => c.id === fixture.awayId);
    if (!home || !away) continue;

    const match = simulateInstantMatch(fixture, home, away, { isKnockout: false });
    applyMatchResultToDivision(div, fixture.id, match);

    const homeOwner = Object.entries(gs.clubAssignments).find(([, cid]) => cid === home.id)?.[0] || null;
    const awayOwner = Object.entries(gs.clubAssignments).find(([, cid]) => cid === away.id)?.[0] || null;

    summaryMatches.push({
      id: fixture.id,
      homeId: home.id,
      awayId: away.id,
      homeName: home.name,
      awayName: away.name,
      homeShort: home.shortName,
      awayShort: away.shortName,
      homeLogo: home.logo || null,
      awayLogo: away.logo || null,
      homeColors: home.colors,
      awayColors: away.colors,
      homeGoals: match.homeGoals,
      awayGoals: match.awayGoals,
      homeOwner,
      awayOwner,
      events: match.events
        .filter((e) => ['goal', 'red'].includes(e.type))
        .slice(0, 12),
    });
  }

  if (otherDiv.fixtures[r]) {
    simulateDivisionRound(otherDiv, r, null);
  }

  gs.lastRoundNumber = r + 1;
  gs.lastRoundMatches = summaryMatches;
  gs.currentRound += 1;
  gs.readyPlayers = {};
  gs.phase = 'round_results';
}

export function createInitialDtLigaState(room, config = {}) {
  const countryCode = config.countryCode || 'arg';
  const tier = Number(config.tier) === 2 ? 2 : 1;
  const doubleLeg = config.doubleLeg !== false;
  const countryData = loadCountryFromDisk(countryCode);
  const year = 2026;

  const tier1 = {
    ...countryData.tier1,
    fixtures: generateRoundRobin(
      countryData.tier1.clubs.map((c) => c.id),
      { doubleLeg, seed: `${room.code}-t1-${year}` }
    ),
  };
  const tier2 = {
    ...countryData.tier2,
    fixtures: generateRoundRobin(
      countryData.tier2.clubs.map((c) => c.id),
      { doubleLeg, seed: `${room.code}-t2-${year}` }
    ),
  };

  room.gameState = {
    gameId: 'dt-liga',
    phase: 'club_select', // 'club_select' | 'between_rounds' | 'round_results' | 'season_over'
    countryCode: countryData.code,
    countryName: countryData.name,
    countryFlag: countryData.flag,
    tier,
    doubleLeg,
    openMarket: true,
    seasonYear: year,
    seasonNumber: 1,
    currentRound: 0,
    tier1,
    tier2,
    clubAssignments: {}, // { playerId: clubId }
    readyPlayers: {},
    lastRoundNumber: 0,
    lastRoundMatches: [],
    playoff: null,
    seasonSummary: null,
    history: [],
    news: [`Sala ${room.code}: arranca la temporada en ${countryData.name}.`],
  };
}

export function handleDtLigaAction(room, playerId, action, data = {}) {
  const gs = room.gameState;
  if (!gs || gs.gameId !== 'dt-liga') return false;
  const isHost = room.hostId === playerId;
  const div = getActiveDivision(gs);

  if (action === 'pick_club' && gs.phase === 'club_select') {
    const clubId = data.clubId;
    const exists = div.clubs.some((c) => c.id === clubId);
    if (!exists) return false;
    const takenByOther = Object.entries(gs.clubAssignments).some(
      ([pid, cid]) => pid !== playerId && cid === clubId
    );
    if (takenByOther) return false;
    gs.clubAssignments[playerId] = clubId;

    const allPicked = room.players.every((p) => Boolean(gs.clubAssignments[p.id]));
    if (allPicked) {
      gs.phase = 'between_rounds';
    }
    return true;
  }

  if (action === 'start_season' && gs.phase === 'club_select' && isHost) {
    const allPicked = room.players.every((p) => Boolean(gs.clubAssignments[p.id]));
    if (!allPicked) return false;
    gs.phase = 'between_rounds';
    return true;
  }

  const myClubId = gs.clubAssignments[playerId];
  const myClub = div.clubs.find((c) => c.id === myClubId);

  if (action === 'set_tactics' && myClub && gs.phase === 'between_rounds') {
    if (data.formation && FORMATIONS[data.formation]) {
      myClub.tactics.formation = data.formation;
      myClub.lineup = autoPickLineup(myClub.players, data.formation);
    }
    if (data.mentality && MENTALITIES[data.mentality]) {
      myClub.tactics.mentality = data.mentality;
    }
    if (data.pressing && PRESSING_STYLES[data.pressing]) {
      myClub.tactics.pressing = data.pressing;
    }
    if (data.swap && Array.isArray(data.swap) && data.swap.length === 2) {
      const [idA, idB] = data.swap;
      const starters = [...myClub.lineup.starters];
      const bench = [...myClub.lineup.bench];
      const sA = starters.indexOf(idA);
      const sB = starters.indexOf(idB);
      const bA = bench.indexOf(idA);
      const bB = bench.indexOf(idB);
      if (sA !== -1 && sB !== -1) {
        [starters[sA], starters[sB]] = [starters[sB], starters[sA]];
      } else if (sA !== -1 && bB !== -1) {
        starters[sA] = idB;
        bench[bB] = idA;
      } else if (bA !== -1 && sB !== -1) {
        starters[sB] = idA;
        bench[bA] = idB;
      } else if (sA !== -1) {
        starters[sA] = idB;
      } else if (bA !== -1) {
        bench[bA] = idB;
      }
      myClub.lineup.starters = starters;
      myClub.lineup.bench = bench;
    }
    myClub.ratings = calculateClubRatings(myClub);
    return true;
  }

  if (action === 'auto_lineup' && myClub && gs.phase === 'between_rounds') {
    const mode = ['fitness', 'mixed'].includes(data?.mode) ? data.mode : 'ovr';
    myClub.lineup = autoPickLineup(myClub.players, myClub.tactics.formation, { mode });
    myClub.ratings = calculateClubRatings(myClub);
    return true;
  }

  if (action === 'buy_player' && myClub && gs.phase === 'between_rounds') {
    const { sellerClubId, targetPlayerId, offerAmount } = data;
    const isHumanSeller = Object.values(gs.clubAssignments).includes(sellerClubId);
    if (isHumanSeller) return false;
    const seller = div.clubs.find((c) => c.id === sellerClubId);
    const targetPlayer = seller?.players.find((p) => p.id === targetPlayerId);
    if (!seller || !targetPlayer) return false;

    const evalRes = evaluateTransferOffer({
      player: targetPlayer,
      offerAmount: Number(offerAmount),
      buyerBudget: myClub.budget,
    });
    if (evalRes.status !== 'accepted') return false;

    const ok = applyBuyTransfer(gs, {
      buyerClubId: myClub.id,
      sellerClubId: seller.id,
      player: targetPlayer,
      fee: evalRes.fee,
    });
    return ok;
  }

  if (action === 'sell_player' && myClub && gs.phase === 'between_rounds') {
    const targetPlayer = myClub.players.find((p) => p.id === data.playerId);
    if (!targetPlayer) return false;
    const fee = generateSellOffer(targetPlayer);
    const res = applySellTransfer(gs, {
      clubId: myClub.id,
      playerId: targetPlayer.id,
      fee,
    });
    return res.ok;
  }

  if (action === 'toggle_ready' && gs.phase === 'between_rounds' && myClub) {
    gs.readyPlayers[playerId] = !gs.readyPlayers[playerId];
    const allReady = room.players.every((p) => Boolean(gs.readyPlayers[p.id]));
    if (allReady) {
      runOnlineRound(gs);
    }
    return true;
  }

  if (action === 'force_simulate_round' && isHost && gs.phase === 'between_rounds') {
    runOnlineRound(gs);
    return true;
  }

  if (action === 'next_round' && isHost && gs.phase === 'round_results') {
    if (gs.currentRound >= div.fixtures.length) {
      // Terminar fechas pendientes de la otra división y resolver Reducido / Temporada
      const otherDiv = gs.tier === 1 ? gs.tier2 : gs.tier1;
      for (let r = 0; r < otherDiv.fixtures.length; r += 1) {
        simulateDivisionRound(otherDiv, r, null);
      }
      if (!gs.playoff) {
        const po = createPromotionPlayoff(gs);
        if (po) {
          gs.playoff = po;
          simulatePlayoffStage(gs);
          simulatePlayoffStage(gs);
        }
      }
      resolveEndOfSeason(gs);
      gs.phase = 'season_over';
    } else {
      gs.phase = 'between_rounds';
    }
    return true;
  }

  if (action === 'next_season' && isHost && gs.phase === 'season_over') {
    const firstHumanId = room.players[0]?.id;
    const carrier = {
      ...gs,
      userTier: gs.tier,
      userClubId: gs.clubAssignments[firstHumanId] || div.clubs[0]?.id,
    };
    startNextSeason(carrier);
    gs.seasonNumber = carrier.seasonNumber;
    gs.seasonYear = carrier.seasonYear;
    gs.currentRound = 0;
    gs.tier1 = carrier.tier1;
    gs.tier2 = carrier.tier2;
    gs.playoff = null;
    gs.seasonSummary = null;
    gs.news = carrier.news;
    gs.lastRoundMatches = [];
    gs.readyPlayers = {};
    // Si todos los humanos estaban en tier 2 y alguno ascendió, mantener vista en su tier si coinciden
    gs.phase = 'between_rounds';
    return true;
  }

  return false;
}

export function serializeDtLigaForPlayer(gs, playerId) {
  const div = getActiveDivision(gs);
  const myClubId = gs.clubAssignments[playerId] || null;
  const myClub = div.clubs.find((c) => c.id === myClubId) || null;
  const t1Table = computeStandings(gs.tier1.clubs, gs.tier1.fixtures);
  const t2Table = computeStandings(gs.tier2.clubs, gs.tier2.fixtures);
  const leaders = computeLeaders(div.clubs);

  const nextFixture =
    div.fixtures[gs.currentRound]?.find(
      (m) => m.homeId === myClubId || m.awayId === myClubId
    ) || null;

  const humanClubIds = new Set(Object.values(gs.clubAssignments));
  const marketPool = div.clubs
    .filter((c) => !humanClubIds.has(c.id))
    .flatMap((c) =>
      c.players.map((p) => ({
        id: p.id,
        name: p.name,
        pos: p.pos,
        role: p.role || p.pos,
        age: p.age,
        ovr: p.ovr,
        pot: p.pot,
        value: p.value,
        clubId: c.id,
        clubName: c.name,
      }))
    )
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 48);

  return {
    gameId: 'dt-liga',
    phase: gs.phase,
    countryCode: gs.countryCode,
    countryName: gs.countryName,
    countryFlag: gs.countryFlag,
    tier: gs.tier,
    divisionName: div.name,
    tier1Name: gs.tier1.name,
    tier2Name: gs.tier2.name,
    seasonYear: gs.seasonYear,
    seasonNumber: gs.seasonNumber,
    currentRound: gs.currentRound,
    totalRounds: div.fixtures.length,
    clubAssignments: gs.clubAssignments,
    readyPlayers: gs.readyPlayers,
    myClubId,
    myClub,
    clubsOverview: div.clubs.map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      logo: c.logo || null,
      colors: c.colors,
      stadium: c.stadium,
      budget: c.budget,
      ratings: c.ratings,
    })),
    nextFixture,
    t1Standings: t1Table,
    t2Standings: t2Table,
    leaders: {
      scorers: leaders.scorers.slice(0, 8),
      assisters: leaders.assisters.slice(0, 8),
    },
    marketPool,
    lastRoundNumber: gs.lastRoundNumber,
    lastRoundMatches: gs.lastRoundMatches,
    seasonSummary: gs.seasonSummary,
    news: gs.news.slice(0, 8),
  };
}
