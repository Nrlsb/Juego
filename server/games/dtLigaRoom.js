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

function findClubById(gs, clubId) {
  if (!clubId) return null;
  return (
    gs.tier1?.clubs?.find((c) => c.id === clubId) ||
    gs.tier2?.clubs?.find((c) => c.id === clubId) ||
    null
  );
}

function createRoomCup(gs) {
  const div = getActiveDivision(gs);
  const totalRounds = Math.max(6, div.fixtures?.length || 16);
  const humanIds = Array.from(new Set(Object.values(gs.clubAssignments || {}))).filter(Boolean);
  const size = div.clubs.length >= 8 ? 8 : 4;
  const participants = [...humanIds];
  const sortedAi = [...div.clubs]
    .filter((c) => !participants.includes(c.id))
    .sort((a, b) => (b.ratings?.overall || b.baseOvr) - (a.ratings?.overall || a.baseOvr));

  for (const c of sortedAi) {
    if (participants.length >= size) break;
    participants.push(c.id);
  }

  const stageNames = size === 8 ? ['Cuartos de Final', 'Semifinales', 'Final'] : ['Semifinales', 'Final'];
  const triggerRounds =
    size === 8
      ? [
          Math.max(1, Math.round(totalRounds * 0.25)),
          Math.max(2, Math.round(totalRounds * 0.55)),
          Math.max(3, Math.round(totalRounds * 0.85)),
        ]
      : [
          Math.max(1, Math.round(totalRounds * 0.45)),
          Math.max(2, Math.round(totalRounds * 0.85)),
        ];

  const firstMatches = [];
  for (let i = 0; i < Math.floor(participants.length / 2); i += 1) {
    firstMatches.push({
      id: `rc-s0-m${i + 1}`,
      homeId: participants[i],
      awayId: participants[participants.length - 1 - i],
      played: false,
      homeGoals: null,
      awayGoals: null,
      penalties: null,
    });
  }

  return {
    name: `Copa de la Sala · ${gs.countryName}`,
    stageIndex: 0,
    stageNames,
    triggerRounds,
    rounds: stageNames.map((_, idx) => (idx === 0 ? firstMatches : [])),
    championId: null,
    championName: null,
    finished: false,
  };
}

function stepRoomCupIfDue(gs) {
  const cup = gs.roomCup;
  if (!cup || cup.finished) return;
  while (!cup.finished) {
    const due = cup.triggerRounds?.[cup.stageIndex] ?? 999;
    if (gs.currentRound < due) break;
    const matches = cup.rounds[cup.stageIndex] || [];
    if (matches.length === 0) break;

    const winners = [];
    for (const m of matches) {
      if (!m.played) {
        const home = findClubById(gs, m.homeId);
        const away = findClubById(gs, m.awayId);
        if (!home || !away) continue;
        const sim = simulateInstantMatch(m, home, away, { isKnockout: true });
        m.played = true;
        m.homeGoals = sim.homeGoals;
        m.awayGoals = sim.awayGoals;
        m.penalties = sim.penalties || null;
      }
      const winnerId =
        m.homeGoals > m.awayGoals
          ? m.homeId
          : m.awayGoals > m.homeGoals
          ? m.awayId
          : m.penalties && m.penalties.away > m.penalties.home
          ? m.awayId
          : m.homeId;
      winners.push(winnerId);
    }

    if (cup.stageIndex >= cup.stageNames.length - 1 || winners.length <= 1) {
      const champId = winners[0];
      const champ = findClubById(gs, champId);
      cup.championId = champId;
      cup.championName = champ?.name || champId;
      cup.finished = true;
      if (champ) {
        champ.budget = Math.round((champ.budget + 5) * 10) / 10;
      }
      gs.news.unshift(`¡${cup.championName} ganó la ${cup.name} (+€5.0M)!`);
      gs.news = gs.news.slice(0, 20);
      break;
    }

    for (const wId of winners) {
      const wClub = findClubById(gs, wId);
      if (wClub) {
        wClub.budget = Math.round((wClub.budget + 1.5) * 10) / 10;
      }
    }

    cup.stageIndex += 1;
    const nextMatches = [];
    for (let i = 0; i < winners.length; i += 2) {
      if (winners[i] && winners[i + 1]) {
        nextMatches.push({
          id: `rc-s${cup.stageIndex}-m${i / 2 + 1}`,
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
  }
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
  stepRoomCupIfDue(gs);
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
    humanOffers: [],
    roomCup: null,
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
      gs.roomCup = createRoomCup(gs);
      gs.phase = 'between_rounds';
    }
    return true;
  }

  if (action === 'start_season' && gs.phase === 'club_select' && isHost) {
    const allPicked = room.players.every((p) => Boolean(gs.clubAssignments[p.id]));
    if (!allPicked) return false;
    gs.roomCup = createRoomCup(gs);
    gs.phase = 'between_rounds';
    return true;
  }

  const myClubId = gs.clubAssignments[playerId];
  const myClub = findClubById(gs, myClubId);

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

  if (action === 'propose_human_transfer' && myClub && gs.phase === 'between_rounds') {
    const { targetClubId, targetPlayerId, offerAmount } = data;
    const fee = Math.round(Number(offerAmount) * 10) / 10;
    if (!Number.isFinite(fee) || fee <= 0 || fee > myClub.budget) return false;
    const sellerEntry = Object.entries(gs.clubAssignments).find(
      ([pid, cid]) => cid === targetClubId && pid !== playerId
    );
    if (!sellerEntry) return false;
    const sellerClub = findClubById(gs, targetClubId);
    const targetPlayer = sellerClub?.players.find((p) => p.id === targetPlayerId);
    if (!sellerClub || !targetPlayer) return false;

    if (!Array.isArray(gs.humanOffers)) gs.humanOffers = [];
    const dup = gs.humanOffers.some(
      (o) => o.fromClubId === myClub.id && o.toClubId === sellerClub.id && o.playerId === targetPlayer.id
    );
    if (dup) return false;

    gs.humanOffers.unshift({
      id: `ho-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      fromPlayerId: playerId,
      fromClubId: myClub.id,
      fromClubName: myClub.name,
      toPlayerId: sellerEntry[0],
      toClubId: sellerClub.id,
      toClubName: sellerClub.name,
      playerId: targetPlayer.id,
      playerName: targetPlayer.name,
      playerPos: targetPlayer.pos,
      playerRole: targetPlayer.role || targetPlayer.pos,
      playerOvr: targetPlayer.ovr,
      playerValue: targetPlayer.value,
      fee,
    });
    return true;
  }

  if (action === 'respond_human_transfer' && myClub && gs.phase === 'between_rounds') {
    if (!Array.isArray(gs.humanOffers)) return false;
    const idx = gs.humanOffers.findIndex(
      (o) => o.id === data.offerId && o.toClubId === myClub.id
    );
    if (idx === -1) return false;
    const offer = gs.humanOffers[idx];

    if (!data.accept) {
      gs.humanOffers.splice(idx, 1);
      gs.news.unshift(`${myClub.name} rechazó la oferta de ${offer.fromClubName} por ${offer.playerName}.`);
      gs.news = gs.news.slice(0, 20);
      return true;
    }

    const buyerClub = findClubById(gs, offer.fromClubId);
    const targetPlayer = myClub.players.find((p) => p.id === offer.playerId);
    const gkCount = myClub.players.filter((p) => p.pos === 'GK').length;
    if (
      !buyerClub ||
      !targetPlayer ||
      buyerClub.budget < offer.fee ||
      myClub.players.length <= 15 ||
      (targetPlayer.pos === 'GK' && gkCount <= 1)
    ) {
      gs.humanOffers.splice(idx, 1);
      return false;
    }

    const ok = applyBuyTransfer(gs, {
      buyerClubId: buyerClub.id,
      sellerClubId: myClub.id,
      player: targetPlayer,
      fee: offer.fee,
    });
    gs.humanOffers.splice(idx, 1);
    return ok;
  }

  if (action === 'cancel_human_transfer' && myClub && gs.phase === 'between_rounds') {
    if (!Array.isArray(gs.humanOffers)) return false;
    const idx = gs.humanOffers.findIndex(
      (o) => o.id === data.offerId && o.fromClubId === myClub.id
    );
    if (idx === -1) return false;
    gs.humanOffers.splice(idx, 1);
    return true;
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
    const humanInT1 = Object.values(gs.clubAssignments || {}).some((cid) =>
      gs.tier1.clubs.some((c) => c.id === cid)
    );
    const humanInT2 = Object.values(gs.clubAssignments || {}).some((cid) =>
      gs.tier2.clubs.some((c) => c.id === cid)
    );
    if (humanInT1 && !humanInT2) gs.tier = 1;
    else if (humanInT2 && !humanInT1) gs.tier = 2;
    gs.playoff = null;
    gs.seasonSummary = null;
    gs.humanOffers = [];
    gs.roomCup = createRoomCup(gs);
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
  const myClubId = gs.clubAssignments[playerId] || null;
  const myClub = findClubById(gs, myClubId);
  const myTier =
    myClubId && gs.tier1.clubs.some((c) => c.id === myClubId)
      ? 1
      : myClubId && gs.tier2.clubs.some((c) => c.id === myClubId)
      ? 2
      : gs.tier;
  const div = myTier === 1 ? gs.tier1 : gs.tier2;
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

  const humanClubsPool = Object.entries(gs.clubAssignments || {})
    .filter(([pid, cid]) => pid !== playerId && cid)
    .map(([, cid]) => findClubById(gs, cid))
    .filter(Boolean)
    .map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      players: c.players.map((p) => ({
        id: p.id,
        name: p.name,
        pos: p.pos,
        role: p.role || p.pos,
        age: p.age,
        ovr: p.ovr,
        pot: p.pot,
        value: p.value,
      })),
    }));

  const humanOffers = (gs.humanOffers || []).filter(
    (o) => o.toClubId === myClubId || o.fromClubId === myClubId
  );

  const roomCupSerialized = gs.roomCup
    ? {
        ...gs.roomCup,
        clubsById: Object.fromEntries(
          [...gs.tier1.clubs, ...gs.tier2.clubs].map((c) => [
            c.id,
            { id: c.id, name: c.name, shortName: c.shortName, logo: c.logo, colors: c.colors },
          ])
        ),
      }
    : null;

  return {
    gameId: 'dt-liga',
    phase: gs.phase,
    countryCode: gs.countryCode,
    countryName: gs.countryName,
    countryFlag: gs.countryFlag,
    tier: myTier,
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
    humanClubsPool,
    humanOffers,
    roomCup: roomCupSerialized,
    lastRoundNumber: gs.lastRoundNumber,
    lastRoundMatches: gs.lastRoundMatches,
    seasonSummary: gs.seasonSummary,
    news: gs.news.slice(0, 8),
  };
}
