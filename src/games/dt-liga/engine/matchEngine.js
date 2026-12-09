import {
  FORMATIONS,
  MENTALITIES,
  PRESSING_STYLES,
  getRoleSlotCompatibility,
} from './constants.js';
import {
  autoPickLineup,
  calculateClubRatings,
  clamp,
  isPlayerAvailable,
} from './squadBuilder.js';

function pickWeightedPlayer(players, weightFn) {
  if (!players.length) return null;
  const weights = players.map((p) => Math.max(0.1, weightFn(p)));
  const total = weights.reduce((acc, w) => acc + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < players.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return players[i];
  }
  return players[players.length - 1];
}

function cloneSideTeam(club) {
  const playerMap = new Map(club.players.map((p) => [p.id, p]));
  const lineup = club.lineup?.starters?.length === 11
    ? club.lineup
    : autoPickLineup(club.players, club.tactics?.formation || '4-3-3');

  const formation = FORMATIONS[club.tactics?.formation] || FORMATIONS['4-3-3'];
  const starters = [];
  const used = new Set();

  formation.slots.forEach((slot, idx) => {
    const p = playerMap.get(lineup.starters[idx]);
    if (p && !used.has(p.id) && isPlayerAvailable(p)) {
      used.add(p.id);
      starters.push({
        ...p,
        slotPos: slot.pos,
        slotRole: slot.role,
        matchStamina: p.stamina,
        matchYellow: 0,
        sentOff: false,
        injured: false,
        goals: 0,
        assists: 0,
        saves: 0,
        liveRating: 6.3,
      });
    }
  });

  // Fallback si algún titular faltara o estuviera sancionado/lesionado (prioriza disponibles)
  if (starters.length < 11) {
    const fallbackPool = [
      ...club.players.filter(isPlayerAvailable),
      ...club.players.filter((p) => !isPlayerAvailable(p)),
    ];
    for (const p of fallbackPool) {
      if (starters.length >= 11) break;
      if (!used.has(p.id)) {
        used.add(p.id);
        const slot = formation.slots[starters.length] || { pos: p.pos, role: p.role || p.pos };
        starters.push({
          ...p,
          slotPos: slot.pos,
          slotRole: slot.role,
          matchStamina: p.stamina,
          matchYellow: 0,
          sentOff: false,
          injured: false,
          goals: 0,
          assists: 0,
          saves: 0,
          liveRating: 6.3,
        });
      }
    }
  }

  const bench = (lineup.bench || [])
    .map((id) => playerMap.get(id))
    .filter((p) => p && !used.has(p.id) && p.suspendedRounds <= 0 && p.injuredRounds <= 0)
    .map((p) => ({
      ...p,
      matchStamina: p.stamina,
      matchYellow: 0,
      sentOff: false,
      injured: false,
      goals: 0,
      assists: 0,
      saves: 0,
      liveRating: 6.3,
    }));

  return {
    id: club.id,
    name: club.name,
    shortName: club.shortName,
    logo: club.logo || null,
    colors: club.colors,
    stadium: club.stadium,
    tactics: {
      formation: formation.id,
      mentality: club.tactics?.mentality || 'balanced',
      pressing: club.tactics?.pressing || 'medium',
    },
    starters,
    bench,
    subbedOut: [],
    subsRemaining: 5,
    sentOffCount: 0,
  };
}

function computePlayerAttrScore(p, slotPos, mentalityId, pressingId) {
  const s = p.stats || {};
  const pac = Number(s.pac ?? p.ovr);
  const sho = Number(s.sho ?? p.ovr);
  const pas = Number(s.pas ?? p.ovr);
  const dri = Number(s.dri ?? p.ovr);
  const def = Number(s.def ?? p.ovr);
  const phy = Number(s.phy ?? p.ovr);

  if (slotPos === 'GK') return def * 0.65 + phy * 0.35;
  if (slotPos === 'DEF') return def * 0.55 + phy * 0.3 + pac * 0.15;
  if (slotPos === 'MID') {
    if (pressingId === 'high') return pas * 0.42 + dri * 0.25 + def * 0.18 + phy * 0.15;
    return pas * 0.45 + dri * 0.3 + sho * 0.15 + def * 0.1;
  }
  if (mentalityId === 'counter') return pac * 0.4 + sho * 0.38 + dri * 0.22;
  return sho * 0.45 + pac * 0.3 + dri * 0.25;
}

function adjustLiveRating(player, delta) {
  if (!player) return;
  const cur = typeof player.liveRating === 'number' ? player.liveRating : 6.3;
  player.liveRating = Math.round(clamp(cur + delta, 4.5, 10) * 10) / 10;
}

function computeLiveTeamStrength(sideTeam, isHome, isKnockout, trainingMods = null) {
  const active = sideTeam.starters.filter((p) => !p.sentOff);
  const mentality = MENTALITIES[sideTeam.tactics.mentality] || MENTALITIES.balanced;
  const pressing = PRESSING_STYLES[sideTeam.tactics.pressing] || PRESSING_STYLES.medium;

  let atkSum = 0;
  let atkN = 0;
  let midSum = 0;
  let midN = 0;
  let defSum = 0;
  let defN = 0;
  let gkScore = 62;

  for (const p of active) {
    const compat = getRoleSlotCompatibility(p.role, p.pos, p.slotRole, p.slotPos);
    const stamFactor = 0.68 + (clamp(p.matchStamina, 15, 100) / 100) * 0.32;
    const moraleFactor = 0.94 + (clamp(p.morale, 20, 100) / 100) * 0.08;
    const injuryPenalty = p.injured ? 0.55 : 1.0;
    const attrScore = computePlayerAttrScore(p, p.slotPos, mentality.id, pressing.id);
    const baseSkill = p.ovr * 0.72 + attrScore * 0.28;
    const eff = baseSkill * compat * stamFactor * moraleFactor * injuryPenalty;

    if (p.slotPos === 'GK') {
      gkScore = eff;
    } else if (p.slotPos === 'DEF') {
      defSum += eff;
      defN += 1;
    } else if (p.slotPos === 'MID') {
      midSum += eff;
      midN += 1;
    } else if (p.slotPos === 'FWD') {
      atkSum += eff;
      atkN += 1;
    }
  }

  const baseOverall = active.length
    ? active.reduce((s, p) => s + p.ovr, 0) / active.length
    : 65;

  const redPenalty = Math.max(0.55, 1 - sideTeam.sentOffCount * 0.13);
  const homeBonus = isHome && !isKnockout ? 1.032 : isHome ? 1.015 : 1.0;
  const trainAtk = trainingMods?.atkMult || 1;
  const trainDef = trainingMods?.defMult || 1;

  const atk = (atkN ? atkSum / atkN : baseOverall) * mentality.atk * redPenalty * homeBonus * trainAtk;
  const mid = (midN ? midSum / midN : baseOverall) * mentality.mid * pressing.midBonus * redPenalty * homeBonus;
  const def =
    ((defN ? defSum / defN : baseOverall) * 0.72 + gkScore * 0.28) *
    mentality.def *
    pressing.defBonus *
    redPenalty *
    homeBonus *
    trainDef;

  return {
    atk,
    mid,
    def,
    gk: gkScore,
    mentality,
    pressing,
  };
}

function getGoalNarrative(scorerName, assisterName) {
  const kinds = [
    `¡Gol de ${scorerName}! Remate cruzado al segundo palo${assisterName ? ` tras pase de ${assisterName}` : ''}.`,
    `¡GOOOL! ${scorerName} define con categoría dentro del área${assisterName ? ` luego de una asistencia de ${assisterName}` : ''}.`,
    `¡Golazo de ${scorerName}! Disparo potente desde la medialuna imposible para el arquero.`,
    `¡GOL de cabeza de ${scorerName}! Conectó un centro preciso${assisterName ? ` de ${assisterName}` : ''}.`,
    `¡GOOOL! Contraataque letal que culmina ${scorerName}${assisterName ? ` con habilitación de ${assisterName}` : ''}.`,
  ];
  return kinds[Math.floor(Math.random() * kinds.length)];
}

export function createLiveMatch(fixture, homeClub, awayClub, options = {}) {
  const {
    isKnockout = false,
    userClubId = null,
    label = null,
    autoSubsForUser = false,
    interactivePenalties = false,
    isDerby = false,
    homeTraining = null,
    awayTraining = null,
    priorHomeGoals = null,
    priorAwayGoals = null,
    skipExtraTime = false,
  } = options;
  return {
    fixtureId: fixture.id,
    round: fixture.round,
    label: label || `Fecha ${fixture.round}`,
    isKnockout,
    isDerby: Boolean(isDerby),
    interactivePenalties: Boolean(interactivePenalties),
    priorHomeGoals: typeof priorHomeGoals === 'number' ? priorHomeGoals : null,
    priorAwayGoals: typeof priorAwayGoals === 'number' ? priorAwayGoals : null,
    skipExtraTime: Boolean(skipExtraTime),
    homeTraining,
    awayTraining,
    userClubId,
    autoSubsForUser: Boolean(autoSubsForUser),
    minute: 0,
    phase: 'first_half', // 'first_half' | 'halftime' | 'second_half' | 'penalties' | 'finished'
    homeGoals: 0,
    awayGoals: 0,
    penalties: null,
    penaltyShootout: null,
    home: cloneSideTeam(homeClub),
    away: cloneSideTeam(awayClub),
    stats: {
      homePossessionTicks: 1,
      awayPossessionTicks: 1,
      homeShots: 0,
      awayShots: 0,
      homeOnTarget: 0,
      awayOnTarget: 0,
      homeXg: 0,
      awayXg: 0,
      homeYellow: 0,
      awayYellow: 0,
      homeRed: 0,
      awayRed: 0,
      homeCorners: 0,
      awayCorners: 0,
    },
    events: [
      {
        minute: 0,
        type: 'kickoff',
        side: 'neutral',
        text: `Arranca el partido en ${homeClub.stadium}.`,
      },
    ],
  };
}

export function makeLiveSubstitution(liveMatch, sideKey, outPlayerId, inPlayerId) {
  const team = liveMatch[sideKey];
  if (!team || team.subsRemaining <= 0) return false;
  const outIdx = team.starters.findIndex((p) => p.id === outPlayerId && !p.sentOff);
  const inIdx = team.bench.findIndex((p) => p.id === inPlayerId);
  if (outIdx === -1 || inIdx === -1) return false;

  const outPlayer = team.starters[outIdx];
  const inPlayer = team.bench[inIdx];

  team.starters[outIdx] = {
    ...inPlayer,
    slotPos: outPlayer.slotPos,
    slotRole: outPlayer.slotRole,
  };
  team.bench.splice(inIdx, 1);
  team.subbedOut.push(outPlayer);
  team.subsRemaining -= 1;

  liveMatch.events.push({
    minute: liveMatch.minute,
    type: 'sub',
    side: sideKey,
    playerId: inPlayer.id,
    outPlayerId: outPlayer.id,
    text: `Cambio en ${team.shortName}: entra ${inPlayer.name} por ${outPlayer.name}.`,
  });
  return true;
}

export function updateLiveTactics(liveMatch, sideKey, patch) {
  const team = liveMatch[sideKey];
  if (!team) return false;
  if (patch.formation && FORMATIONS[patch.formation] && patch.formation !== team.tactics.formation) {
    const newFormation = FORMATIONS[patch.formation];
    team.tactics.formation = newFormation.id;
    const assigned = new Set();
    const newSlotAssignments = new Map();

    // Asignar primero al arquero en slot GK y luego los de campo por compatibilidad
    newFormation.slots.forEach((slot, sIdx) => {
      if (slot.pos === 'GK') {
        const gk =
          team.starters.find((p) => !assigned.has(p.id) && p.pos === 'GK') ||
          team.starters.find((p) => !assigned.has(p.id));
        if (gk) {
          assigned.add(gk.id);
          newSlotAssignments.set(gk.id, { slotPos: slot.pos, slotRole: slot.role, sIdx });
        }
      }
    });

    newFormation.slots.forEach((slot, sIdx) => {
      if (slot.pos === 'GK') return;
      const candidates = team.starters
        .filter((p) => !assigned.has(p.id))
        .sort(
          (a, b) =>
            getRoleSlotCompatibility(b.role, b.pos, slot.role, slot.pos) -
            getRoleSlotCompatibility(a.role, a.pos, slot.role, slot.pos)
        );
      if (candidates[0]) {
        assigned.add(candidates[0].id);
        newSlotAssignments.set(candidates[0].id, { slotPos: slot.pos, slotRole: slot.role, sIdx });
      }
    });

    team.starters.forEach((p) => {
      const target = newSlotAssignments.get(p.id);
      if (target) {
        p.slotPos = target.slotPos;
        p.slotRole = target.slotRole;
      }
    });
    team.starters.sort(
      (a, b) =>
        (newSlotAssignments.get(a.id)?.sIdx ?? 99) - (newSlotAssignments.get(b.id)?.sIdx ?? 99)
    );

    liveMatch.events.push({
      minute: liveMatch.minute,
      type: 'tactic',
      side: sideKey,
      text: `Ajuste táctico en ${team.shortName}: pasa a formar ${newFormation.id}.`,
    });
  }
  if (patch.mentality && MENTALITIES[patch.mentality]) {
    team.tactics.mentality = patch.mentality;
  }
  if (patch.pressing && PRESSING_STYLES[patch.pressing]) {
    team.tactics.pressing = patch.pressing;
  }
  return true;
}

export function setLiveAutoSubs(liveMatch, enabled) {
  if (!liveMatch) return false;
  liveMatch.autoSubsForUser = Boolean(enabled);
  return true;
}

function maybeAiSubstitute(liveMatch, sideKey) {
  const team = liveMatch[sideKey];
  if (!team) return;
  const isUserTeam = team.id === liveMatch.userClubId;
  if (isUserTeam && !liveMatch.autoSubsForUser) return;
  if (team.subsRemaining <= 0 || team.bench.length === 0) return;

  // Priorizar reemplazo inmediato si hay un jugador tocado/lesionado
  const injuredOut = team.starters.find(
    (p) => !p.sentOff && p.slotPos !== 'GK' && p.injured
  );

  let outPlayer = injuredOut || null;
  if (!outPlayer) {
    if (liveMatch.minute < 58 || liveMatch.minute > 86) return;
    if (Math.random() > (isUserTeam ? 0.22 : 0.14)) return;

    const candidatesOut = team.starters
      .filter((p) => !p.sentOff && p.slotPos !== 'GK')
      .sort((a, b) => a.matchStamina - b.matchStamina);
    const tired = candidatesOut[0];
    if (!tired || tired.matchStamina > 75) return;
    outPlayer = tired;
  }

  const inPlayer = team.bench
    .filter((b) => b.pos !== 'GK')
    .sort((a, b) => {
      const aRoleBonus = a.role === outPlayer.slotRole ? 12 : a.pos === outPlayer.slotPos ? 8 : 0;
      const bRoleBonus = b.role === outPlayer.slotRole ? 12 : b.pos === outPlayer.slotPos ? 8 : 0;
      return b.ovr + bRoleBonus - (a.ovr + aRoleBonus);
    })[0];

  if (inPlayer) {
    makeLiveSubstitution(liveMatch, sideKey, outPlayer.id, inPlayer.id);
  }
}

function drainStamina(team) {
  const mentality = MENTALITIES[team.tactics.mentality] || MENTALITIES.balanced;
  const pressing = PRESSING_STYLES[team.tactics.pressing] || PRESSING_STYLES.medium;
  const drainFactor = mentality.staminaMult * pressing.staminaMult;

  for (const p of team.starters) {
    if (p.sentOff) continue;
    const baseDrain = p.slotPos === 'GK' ? 0.08 : p.slotPos === 'MID' ? 0.37 : 0.31;
    const phyVal = Number(p.stats?.phy ?? p.ovr ?? 70);
    const phyFactor = clamp(1.14 - (phyVal / 100) * 0.26, 0.84, 1.08);
    const injMult = p.injured ? 1.25 : 1.0;
    p.matchStamina = clamp(p.matchStamina - baseDrain * drainFactor * phyFactor * injMult, 18, 100);
  }
}

function buildPenaltyTakers(team) {
  const active = team.starters.filter((p) => !p.sentOff);
  const outfield = active
    .filter((p) => p.slotPos !== 'GK')
    .sort((a, b) => {
      const sa = Number(a.stats?.sho ?? a.ovr) * 0.65 + a.ovr * 0.35;
      const sb = Number(b.stats?.sho ?? b.ovr) * 0.65 + b.ovr * 0.35;
      return sb - sa;
    });
  const gk = active.filter((p) => p.slotPos === 'GK');
  return [...outfield, ...gk].map((p) => ({
    id: p.id,
    name: p.name,
    sho: Number(p.stats?.sho ?? p.ovr),
  }));
}

export function initPenaltyShootout(liveMatch) {
  if (liveMatch.penaltyShootout) return liveMatch;
  liveMatch.penaltyShootout = {
    homeScore: 0,
    awayScore: 0,
    homeKicks: [],
    awayKicks: [],
    turn: 'home',
    kickIndexHome: 0,
    kickIndexAway: 0,
    homeTakers: buildPenaltyTakers(liveMatch.home),
    awayTakers: buildPenaltyTakers(liveMatch.away),
    finished: false,
  };
  liveMatch.phase = 'penalties';
  const hasPrior =
    typeof liveMatch.priorHomeGoals === 'number' &&
    typeof liveMatch.priorAwayGoals === 'number';
  const aggHome = (liveMatch.homeGoals || 0) + (liveMatch.priorHomeGoals || 0);
  const aggAway = (liveMatch.awayGoals || 0) + (liveMatch.priorAwayGoals || 0);
  const endPhaseLabel = liveMatch.skipExtraTime
    ? 'Final de los 90\''
    : 'Final del alargue';
  const scoreLabel = hasPrior
    ? `Global ${aggHome}-${aggAway}`
    : `${liveMatch.homeGoals}-${liveMatch.awayGoals}`;

  liveMatch.events.push({
    minute: liveMatch.skipExtraTime ? 90 : 120,
    type: 'penalties_start',
    side: 'neutral',
    text: `${endPhaseLabel} (${scoreLabel}). ¡Se define por penales!`,
  });
  return liveMatch;
}

export function stepPenaltyKick(liveMatch) {
  const ps = liveMatch.penaltyShootout;
  if (!ps || ps.finished) return { liveMatch, scored: false, finished: true };

  const side = ps.turn;
  const takers = side === 'home' ? ps.homeTakers : ps.awayTakers;
  const idx = side === 'home' ? ps.kickIndexHome : ps.kickIndexAway;
  const taker = takers[idx % Math.max(1, takers.length)] || { name: 'Jugador', sho: 70 };

  const oppTeam = side === 'home' ? liveMatch.away : liveMatch.home;
  const oppGk = oppTeam.starters.find((p) => p.slotPos === 'GK' && !p.sentOff) || oppTeam.starters[0];
  const gkDef = Number(oppGk?.stats?.def ?? oppGk?.ovr ?? 70);
  const prob = clamp(0.74 + (taker.sho - gkDef) * 0.004, 0.56, 0.9);
  const scored = Math.random() < prob;

  const entry = { takerName: taker.name, scored };
  if (side === 'home') {
    ps.homeKicks.push(entry);
    if (scored) ps.homeScore += 1;
    ps.kickIndexHome += 1;
    ps.turn = 'away';
  } else {
    ps.awayKicks.push(entry);
    if (scored) ps.awayScore += 1;
    ps.kickIndexAway += 1;
    ps.turn = 'home';
  }

  const teamShort = side === 'home' ? liveMatch.home.shortName : liveMatch.away.shortName;
  liveMatch.events.push({
    minute: 120,
    type: 'penalty_kick',
    side,
    text: scored
      ? `¡GOL de penal de ${taker.name} (${teamShort})! (${ps.homeScore}-${ps.awayScore})`
      : `¡FALLÓ ${taker.name} (${teamShort})! Atajó o afuera. (${ps.homeScore}-${ps.awayScore})`,
  });

  const hLen = ps.homeKicks.length;
  const aLen = ps.awayKicks.length;
  let isOver = false;
  if (hLen <= 5 && aLen <= 5) {
    const hRem = 5 - hLen;
    const aRem = 5 - aLen;
    if (ps.homeScore > ps.awayScore + aRem || ps.awayScore > ps.homeScore + hRem) {
      isOver = true;
    } else if (hLen === 5 && aLen === 5 && ps.homeScore !== ps.awayScore) {
      isOver = true;
    }
  } else if (hLen === aLen && ps.homeScore !== ps.awayScore) {
    isOver = true;
  }

  if (isOver) {
    ps.finished = true;
    liveMatch.penalties = {
      home: ps.homeScore,
      away: ps.awayScore,
      homeKicks: ps.homeKicks,
      awayKicks: ps.awayKicks,
    };
    const winnerName = ps.homeScore > ps.awayScore ? liveMatch.home.name : liveMatch.away.name;
    liveMatch.events.push({
      minute: 120,
      type: 'penalties',
      side: ps.homeScore > ps.awayScore ? 'home' : 'away',
      text: `Definición por penales: ${liveMatch.home.shortName} ${ps.homeScore} - ${ps.awayScore} ${liveMatch.away.shortName}. ¡Avanza ${winnerName}!`,
    });
    liveMatch.phase = 'finished';
    liveMatch.events.push({
      minute: 120,
      type: 'fulltime',
      side: 'neutral',
      text: `Final del partido: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
    });
  }

  return { liveMatch, scored, finished: isOver };
}

export function resolvePenaltiesInstant(liveMatch) {
  if (!liveMatch.penaltyShootout) {
    initPenaltyShootout(liveMatch);
  }
  let guard = 0;
  while (liveMatch.penaltyShootout && !liveMatch.penaltyShootout.finished && guard < 40) {
    guard += 1;
    stepPenaltyKick(liveMatch);
  }
  return liveMatch;
}

function resolveKnockoutIfTied(liveMatch) {
  const priorHome = liveMatch.priorHomeGoals || 0;
  const priorAway = liveMatch.priorAwayGoals || 0;
  const aggHome = liveMatch.homeGoals + priorHome;
  const aggAway = liveMatch.awayGoals + priorAway;
  if (!liveMatch.isKnockout || aggHome !== aggAway) return false;

  if (!liveMatch.skipExtraTime) {
    // Simular alargue compacto (minutos 91..120)
    for (let m = 91; m <= 120; m += 1) {
      liveMatch.minute = m;
      const homeStr = computeLiveTeamStrength(liveMatch.home, true, true, liveMatch.homeTraining);
      const awayStr = computeLiveTeamStrength(liveMatch.away, false, true, liveMatch.awayTraining);
      if (Math.random() < 0.032) {
        const homeTurn = Math.random() < homeStr.mid / (homeStr.mid + awayStr.mid);
        const atkKey = homeTurn ? 'home' : 'away';
        const atkTeam = liveMatch[atkKey];
        const defStr = homeTurn ? awayStr : homeStr;
        const atkStr = homeTurn ? homeStr : awayStr;
        const goalProb = clamp(0.24 + (atkStr.atk - defStr.def) * 0.009, 0.12, 0.42);
        if (Math.random() < goalProb) {
          const activeAtk = atkTeam.starters.filter((p) => !p.sentOff && p.slotPos !== 'GK');
          const scorer = pickWeightedPlayer(activeAtk, (p) =>
            (p.slotPos === 'FWD' ? 4 : p.slotPos === 'MID' ? 2 : 0.6) * (0.7 + Number(p.stats?.sho ?? 70) / 200)
          );
          if (scorer) {
            scorer.goals += 1;
            adjustLiveRating(scorer, 0.9);
            if (atkKey === 'home') liveMatch.homeGoals += 1;
            else liveMatch.awayGoals += 1;
            liveMatch.events.push({
              minute: m,
              type: 'goal',
              side: atkKey,
              playerId: scorer.id,
              text: `[Alargue] ${getGoalNarrative(scorer.name, null)}`,
            });
          }
        }
      }
    }
  }

  const finalAggHome = liveMatch.homeGoals + priorHome;
  const finalAggAway = liveMatch.awayGoals + priorAway;
  if (finalAggHome === finalAggAway) {
    initPenaltyShootout(liveMatch);
    if (!liveMatch.interactivePenalties) {
      resolvePenaltiesInstant(liveMatch);
      return false;
    }
    return true; // Pausa en phase === 'penalties' para tanda interactiva
  }
  return false;
}

export function stepLiveMatch(liveMatch, minutesToAdvance = 1) {
  if (liveMatch.phase === 'finished' || liveMatch.phase === 'penalties') return liveMatch;

  if (liveMatch.phase === 'halftime') {
    liveMatch.phase = 'second_half';
    for (const side of ['home', 'away']) {
      for (const p of liveMatch[side].starters) {
        if (!p.sentOff) p.matchStamina = clamp(p.matchStamina + 6, 20, 100);
      }
    }
    liveMatch.events.push({
      minute: 45,
      type: 'halftime_end',
      side: 'neutral',
      text: 'Comienza el segundo tiempo.',
    });
  }

  for (let i = 0; i < minutesToAdvance; i += 1) {
    if (liveMatch.minute >= 90) {
      const pausedForPenalties = resolveKnockoutIfTied(liveMatch);
      if (pausedForPenalties) break;
      if (liveMatch.phase !== 'finished') {
        liveMatch.phase = 'finished';
        liveMatch.events.push({
          minute: liveMatch.minute,
          type: 'fulltime',
          side: 'neutral',
          text: `Final del partido: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
        });
      }
      break;
    }

    liveMatch.minute += 1;
    const min = liveMatch.minute;

    drainStamina(liveMatch.home);
    drainStamina(liveMatch.away);
    maybeAiSubstitute(liveMatch, 'home');
    maybeAiSubstitute(liveMatch, 'away');

    const homeStr = computeLiveTeamStrength(liveMatch.home, true, liveMatch.isKnockout, liveMatch.homeTraining);
    const awayStr = computeLiveTeamStrength(liveMatch.away, false, liveMatch.isKnockout, liveMatch.awayTraining);

    const homeMidShare = clamp(homeStr.mid / (homeStr.mid + awayStr.mid), 0.3, 0.7);
    if (Math.random() < homeMidShare) {
      liveMatch.stats.homePossessionTicks += 1;
    } else {
      liveMatch.stats.awayPossessionTicks += 1;
    }

    // Pequeño ajuste de nota por dominio cada 15 min
    if (min % 15 === 0) {
      const domSide = homeMidShare >= 0.5 ? liveMatch.home : liveMatch.away;
      domSide.starters.forEach((p) => {
        if (!p.sentOff) adjustLiveRating(p, 0.05);
      });
    }

    // Probabilidad de jugada de ataque en este minuto (~25% por minuto)
    if (Math.random() < 0.25) {
      const isHomeAtk = Math.random() < homeMidShare;
      const atkKey = isHomeAtk ? 'home' : 'away';
      const defKey = isHomeAtk ? 'away' : 'home';
      const atkTeam = liveMatch[atkKey];
      const defTeam = liveMatch[defKey];
      const atkStr = isHomeAtk ? homeStr : awayStr;
      const defStr = isHomeAtk ? awayStr : homeStr;

      const activeAtk = atkTeam.starters.filter((p) => !p.sentOff);
      const outfieldAtk = activeAtk.filter((p) => p.slotPos !== 'GK');
      const gkDef = defTeam.starters.find((p) => p.slotPos === 'GK' && !p.sentOff);

      const shooter = pickWeightedPlayer(outfieldAtk, (p) => {
        const roleBase = p.slotPos === 'FWD' ? 4.4 : p.slotPos === 'MID' ? 2.1 : 0.5;
        const shoFactor = 0.65 + (Number(p.stats?.sho ?? p.ovr) / 100) * 0.6;
        return roleBase * shoFactor;
      });

      const shooterSho = Number(shooter?.stats?.sho ?? shooter?.ovr ?? 70);
      const gkDefStat = Number(gkDef?.stats?.def ?? gkDef?.ovr ?? 70);
      const diff = atkStr.atk - defStr.def;
      const shotQuality = clamp(
        0.11 + diff * 0.0055 + (shooterSho - gkDefStat) * 0.0014,
        0.045,
        0.26
      );

      if (atkKey === 'home') {
        liveMatch.stats.homeShots += 1;
        liveMatch.stats.homeXg = Math.round((liveMatch.stats.homeXg + shotQuality) * 100) / 100;
      } else {
        liveMatch.stats.awayShots += 1;
        liveMatch.stats.awayXg = Math.round((liveMatch.stats.awayXg + shotQuality) * 100) / 100;
      }

      const roll = Math.random();
      const goalProb = shotQuality * 0.92;
      const onTargetProb = clamp(0.45 + diff * 0.006, 0.28, 0.65);

      if (roll < goalProb) {
        const scorer = shooter;
        const assisters = outfieldAtk.filter((p) => p.id !== scorer?.id);
        const assister =
          Math.random() < 0.72
            ? pickWeightedPlayer(assisters, (p) => {
                const base = p.slotPos === 'MID' ? 3.2 : p.slotPos === 'FWD' ? 2.3 : 1.0;
                const pasFactor = 0.65 + (Number(p.stats?.pas ?? p.ovr) / 100) * 0.6;
                return base * pasFactor;
              })
            : null;

        if (scorer) {
          scorer.goals += 1;
          adjustLiveRating(scorer, 0.9);
          if (assister) {
            assister.assists += 1;
            adjustLiveRating(assister, 0.5);
          }
          if (gkDef) adjustLiveRating(gkDef, -0.2);
          defTeam.starters
            .filter((p) => !p.sentOff && p.slotPos === 'DEF')
            .forEach((d) => adjustLiveRating(d, -0.15));

          if (atkKey === 'home') {
            liveMatch.homeGoals += 1;
            liveMatch.stats.homeOnTarget += 1;
          } else {
            liveMatch.awayGoals += 1;
            liveMatch.stats.awayOnTarget += 1;
          }

          liveMatch.events.push({
            minute: min,
            type: 'goal',
            side: atkKey,
            playerId: scorer.id,
            assistPlayerId: assister?.id || null,
            text: getGoalNarrative(scorer.name, assister?.name),
          });
        }
      } else if (roll < onTargetProb) {
        if (atkKey === 'home') {
          liveMatch.stats.homeOnTarget += 1;
        } else {
          liveMatch.stats.awayOnTarget += 1;
        }

        if (Math.random() < 0.14) {
          liveMatch.events.push({
            minute: min,
            type: 'woodwork',
            side: atkKey,
            text: `¡Al palo! ${shooter?.name || atkTeam.shortName} estrelló el remate en el travesaño.`,
          });
        } else if (Math.random() < 0.42) {
          if (atkKey === 'home') liveMatch.stats.homeCorners += 1;
          else liveMatch.stats.awayCorners += 1;
          if (gkDef) {
            gkDef.saves = (gkDef.saves || 0) + 1;
            adjustLiveRating(gkDef, 0.25);
          }
          liveMatch.events.push({
            minute: min,
            type: 'save',
            side: defKey,
            text: `Gran atajada de ${gkDef?.name || 'el arquero'} ante un disparo de ${shooter?.name || atkTeam.shortName}.`,
          });
        }
      }
    }

    // Eventos disciplinarios y lesiones leves (~4.2% por minuto)
    if (Math.random() < 0.042) {
      const sideKey = Math.random() < 0.5 ? 'home' : 'away';
      const team = liveMatch[sideKey];
      const str = sideKey === 'home' ? homeStr : awayStr;
      const derbyCardMult = liveMatch.isDerby ? 1.12 : 1.0;
      const cardMult = str.mentality.cardMult * str.pressing.cardMult * derbyCardMult;
      const trainMeta = sideKey === 'home' ? liveMatch.homeTraining : liveMatch.awayTraining;
      const injuryMult = trainMeta?.injuryMult ?? 1.0;

      if (Math.random() < 0.88 * cardMult) {
        const eligible = team.starters.filter((p) => !p.sentOff && p.slotPos !== 'GK');
        const player = pickWeightedPlayer(eligible, (p) =>
          p.slotPos === 'DEF' ? 2.4 : p.slotPos === 'MID' ? 2.1 : 1.0
        );
        if (player) {
          if (Math.random() < 0.04) {
            player.sentOff = true;
            adjustLiveRating(player, -1.5);
            team.sentOffCount += 1;
            if (sideKey === 'home') liveMatch.stats.homeRed += 1;
            else liveMatch.stats.awayRed += 1;
            liveMatch.events.push({
              minute: min,
              type: 'red',
              side: sideKey,
              playerId: player.id,
              text: `¡Tarjeta roja directa para ${player.name} (${team.shortName}) por entrada durísima!`,
            });
          } else {
            player.matchYellow += 1;
            adjustLiveRating(player, -0.3);
            if (sideKey === 'home') liveMatch.stats.homeYellow += 1;
            else liveMatch.stats.awayYellow += 1;
            if (player.matchYellow >= 2) {
              player.sentOff = true;
              adjustLiveRating(player, -1.2);
              team.sentOffCount += 1;
              if (sideKey === 'home') liveMatch.stats.homeRed += 1;
              else liveMatch.stats.awayRed += 1;
              liveMatch.events.push({
                minute: min,
                type: 'red',
                side: sideKey,
                playerId: player.id,
                text: `¡Doble amarilla y expulsión para ${player.name} (${team.shortName})!`,
              });
            } else {
              liveMatch.events.push({
                minute: min,
                type: 'yellow',
                side: sideKey,
                playerId: player.id,
                text: `Tarjeta amarilla para ${player.name} (${team.shortName}).`,
              });
            }
          }
        }
      } else if (Math.random() < 0.18 * injuryMult) {
        // Lesión muscular ocasional
        const eligible = team.starters.filter((p) => !p.sentOff && p.slotPos !== 'GK' && !p.injured);
        const injuredPlayer = pickWeightedPlayer(eligible, (p) => (p.matchStamina < 60 ? 3 : 1));
        if (injuredPlayer) {
          injuredPlayer.injured = true;
          liveMatch.events.push({
            minute: min,
            type: 'injury',
            side: sideKey,
            playerId: injuredPlayer.id,
            text: `Molestia física para ${injuredPlayer.name} (${team.shortName}), rinde mermado hasta que lo reemplacen.`,
          });
        }
      }
    }

    if (min === 45 && minutesToAdvance < 45) {
      liveMatch.phase = 'halftime';
      liveMatch.events.push({
        minute: 45,
        type: 'halftime',
        side: 'neutral',
        text: `Entretiempo: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
      });
      break;
    }

    if (min === 90) {
      const pausedForPenalties = resolveKnockoutIfTied(liveMatch);
      if (pausedForPenalties) break;
      if (liveMatch.phase !== 'finished') {
        liveMatch.phase = 'finished';
        liveMatch.events.push({
          minute: liveMatch.minute,
          type: 'fulltime',
          side: 'neutral',
          text: `Final del partido: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
        });
      }
      break;
    }
  }

  return liveMatch;
}

export function simulateInstantMatch(fixture, homeClub, awayClub, options = {}) {
  const match = createLiveMatch(fixture, homeClub, awayClub, {
    ...options,
    interactivePenalties: false,
  });
  stepLiveMatch(match, 95);
  if (match.phase !== 'finished') {
    stepLiveMatch(match, 95);
  }
  return match;
}

export function extractCompactStats(liveMatch) {
  const totalTicks =
    liveMatch.stats.homePossessionTicks + liveMatch.stats.awayPossessionTicks || 1;
  const homePossession = Math.round((liveMatch.stats.homePossessionTicks / totalTicks) * 100);
  return {
    homePossession,
    awayPossession: 100 - homePossession,
    homeShots: liveMatch.stats.homeShots,
    awayShots: liveMatch.stats.awayShots,
    homeOnTarget: liveMatch.stats.homeOnTarget,
    awayOnTarget: liveMatch.stats.awayOnTarget,
    homeXg: liveMatch.stats.homeXg,
    awayXg: liveMatch.stats.awayXg,
    homeYellow: liveMatch.stats.homeYellow,
    awayYellow: liveMatch.stats.awayYellow,
    homeRed: liveMatch.stats.homeRed,
    awayRed: liveMatch.stats.awayRed,
    homeCorners: liveMatch.stats.homeCorners,
    awayCorners: liveMatch.stats.awayCorners,
  };
}

export function applyMatchResultToDivision(division, fixtureId, liveMatch) {
  const fixture = division.fixtures
    .flat()
    .find((f) => f.id === fixtureId);

  if (fixture) {
    fixture.played = true;
    fixture.homeGoals = liveMatch.homeGoals;
    fixture.awayGoals = liveMatch.awayGoals;
    fixture.penalties = liveMatch.penalties || null;
    fixture.stats = extractCompactStats(liveMatch);
    fixture.events = liveMatch.events.filter((e) =>
      ['goal', 'red', 'penalties', 'injury'].includes(e.type)
    );
  }

  const updateClubAfterMatch = (clubId, sideTeam, goalsFor, goalsAgainst) => {
    const club = division.clubs.find((c) => c.id === clubId);
    if (!club) return;

    const matchParticipants = new Map();
    for (const p of [...sideTeam.starters, ...sideTeam.subbedOut]) {
      matchParticipants.set(p.id, p);
    }

    const won = goalsFor > goalsAgainst;
    const drew = goalsFor === goalsAgainst;

    for (const player of club.players) {
      // Bajar sanciones/lesiones previas antes de sumar nuevas del partido
      if (player.suspendedRounds > 0) player.suspendedRounds -= 1;
      if (player.injuredRounds > 0) player.injuredRounds -= 1;

      const playedInfo = matchParticipants.get(player.id);
      if (playedInfo) {
        player.stamina = clamp(Math.round(playedInfo.matchStamina + 14), 35, 100);
        player.seasonStats.apps += 1;
        player.seasonStats.goals += playedInfo.goals || 0;
        player.seasonStats.assists += playedInfo.assists || 0;
        player.seasonStats.yellow += playedInfo.matchYellow || 0;
        if (playedInfo.sentOff) {
          player.seasonStats.red += 1;
          player.suspendedRounds = Math.max(player.suspendedRounds, 1);
        }
        if (playedInfo.matchYellow === 1) {
          player.yellowCards += 1;
          if (player.yellowCards >= 5) {
            player.yellowCards = 0;
            player.suspendedRounds = Math.max(player.suspendedRounds, 1);
          }
        }
        if (playedInfo.injured) {
          player.injuredRounds = Math.max(player.injuredRounds, 1 + Math.floor(Math.random() * 2));
        }
        if (player.pos === 'GK' && goalsAgainst === 0) {
          player.seasonStats.cleanSheets += 1;
        }
        const baseMatchRating =
          typeof playedInfo.liveRating === 'number'
            ? playedInfo.liveRating + (won ? 0.4 : drew ? 0.1 : -0.3)
            : 6.4 +
              (won ? 0.6 : drew ? 0.1 : -0.4) +
              (playedInfo.goals || 0) * 0.9 +
              (playedInfo.assists || 0) * 0.5 -
              (playedInfo.sentOff ? 1.5 : 0);
        const matchRating = clamp(Math.round(baseMatchRating * 10) / 10, 4.5, 10);
        player.seasonStats.ratingSum = Math.round((player.seasonStats.ratingSum + matchRating) * 10) / 10;
      } else {
        // Descanso y recuperación para los que no jugaron
        player.stamina = clamp(player.stamina + 26, 40, 100);
      }

      const moraleDelta = won ? 3 : drew ? 0 : -3;
      player.morale = clamp(player.morale + moraleDelta, 30, 100);
    }

    // Recaudación de taquilla local
    if (sideTeam.id === liveMatch.home.id) {
      const boxOffice = division.tier === 1 ? 0.45 : 0.15;
      club.budget = Math.round((club.budget + boxOffice) * 10) / 10;
    }

    // Reacomodar lineup si alguien quedó suspendido/lesionado
    club.lineup = autoPickLineup(club.players, club.tactics.formation);
    club.ratings = calculateClubRatings(club);
  };

  updateClubAfterMatch(liveMatch.home.id, liveMatch.home, liveMatch.homeGoals, liveMatch.awayGoals);
  updateClubAfterMatch(liveMatch.away.id, liveMatch.away, liveMatch.awayGoals, liveMatch.homeGoals);
}
