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
    if (p && !used.has(p.id)) {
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
      });
    }
  });

  // Fallback si algún titular faltara
  if (starters.length < 11) {
    for (const p of club.players) {
      if (starters.length >= 11) break;
      if (!used.has(p.id)) {
        used.add(p.id);
        const slot = formation.slots[starters.length] || { pos: p.pos, role: p.pos };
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

function computeLiveTeamStrength(sideTeam, isHome, isKnockout) {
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
    const eff = p.ovr * compat * stamFactor * moraleFactor;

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

  const atk = (atkN ? atkSum / atkN : baseOverall) * mentality.atk * redPenalty * homeBonus;
  const mid = (midN ? midSum / midN : baseOverall) * mentality.mid * pressing.midBonus * redPenalty * homeBonus;
  const def =
    ((defN ? defSum / defN : baseOverall) * 0.72 + gkScore * 0.28) *
    mentality.def *
    pressing.defBonus *
    redPenalty *
    homeBonus;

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
  } = options;
  return {
    fixtureId: fixture.id,
    round: fixture.round,
    label: label || `Fecha ${fixture.round}`,
    isKnockout,
    userClubId,
    autoSubsForUser: Boolean(autoSubsForUser),
    minute: 0,
    phase: 'first_half', // 'first_half' | 'halftime' | 'second_half' | 'finished'
    homeGoals: 0,
    awayGoals: 0,
    penalties: null,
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
    p.matchStamina = clamp(p.matchStamina - baseDrain * drainFactor, 18, 100);
  }
}

function resolveKnockoutIfTied(liveMatch) {
  if (!liveMatch.isKnockout || liveMatch.homeGoals !== liveMatch.awayGoals) return;

  // Simular alargue compacto (minutos 91..120)
  for (let m = 91; m <= 120; m += 1) {
    liveMatch.minute = m;
    const homeStr = computeLiveTeamStrength(liveMatch.home, true, true);
    const awayStr = computeLiveTeamStrength(liveMatch.away, false, true);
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
          p.slotPos === 'FWD' ? 4 : p.slotPos === 'MID' ? 2 : 0.6
        );
        if (scorer) {
          scorer.goals += 1;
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

  if (liveMatch.homeGoals === liveMatch.awayGoals) {
    const hRatings = computeLiveTeamStrength(liveMatch.home, true, true);
    const aRatings = computeLiveTeamStrength(liveMatch.away, false, true);
    let hPen = 0;
    let aPen = 0;
    for (let i = 0; i < 5; i += 1) {
      if (Math.random() < clamp(0.75 + (hRatings.atk - aRatings.gk) * 0.004, 0.62, 0.88)) hPen += 1;
      if (Math.random() < clamp(0.75 + (aRatings.atk - hRatings.gk) * 0.004, 0.62, 0.88)) aPen += 1;
    }
    while (hPen === aPen) {
      const hs = Math.random() < 0.76;
      const as = Math.random() < 0.76;
      if (hs) hPen += 1;
      if (as) aPen += 1;
    }
    liveMatch.penalties = { home: hPen, away: aPen };
    const winnerName = hPen > aPen ? liveMatch.home.name : liveMatch.away.name;
    liveMatch.events.push({
      minute: 120,
      type: 'penalties',
      side: hPen > aPen ? 'home' : 'away',
      text: `Definición por penales: ${liveMatch.home.shortName} ${hPen} - ${aPen} ${liveMatch.away.shortName}. ¡Avanza ${winnerName}!`,
    });
  }
}

export function stepLiveMatch(liveMatch, minutesToAdvance = 1) {
  if (liveMatch.phase === 'finished') return liveMatch;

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
      resolveKnockoutIfTied(liveMatch);
      liveMatch.phase = 'finished';
      liveMatch.events.push({
        minute: liveMatch.minute,
        type: 'fulltime',
        side: 'neutral',
        text: `Final del partido: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
      });
      break;
    }

    liveMatch.minute += 1;
    const min = liveMatch.minute;

    drainStamina(liveMatch.home);
    drainStamina(liveMatch.away);
    maybeAiSubstitute(liveMatch, 'home');
    maybeAiSubstitute(liveMatch, 'away');

    const homeStr = computeLiveTeamStrength(liveMatch.home, true, liveMatch.isKnockout);
    const awayStr = computeLiveTeamStrength(liveMatch.away, false, liveMatch.isKnockout);

    const homeMidShare = clamp(homeStr.mid / (homeStr.mid + awayStr.mid), 0.3, 0.7);
    if (Math.random() < homeMidShare) {
      liveMatch.stats.homePossessionTicks += 1;
    } else {
      liveMatch.stats.awayPossessionTicks += 1;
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

      const diff = atkStr.atk - defStr.def;
      const shotQuality = clamp(0.11 + diff * 0.0055, 0.045, 0.25);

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
        const scorer = pickWeightedPlayer(outfieldAtk, (p) =>
          p.slotPos === 'FWD' ? 4.5 : p.slotPos === 'MID' ? 2.1 : 0.5
        );
        const assisters = outfieldAtk.filter((p) => p.id !== scorer?.id);
        const assister =
          Math.random() < 0.72
            ? pickWeightedPlayer(assisters, (p) =>
                p.slotPos === 'MID' ? 3.2 : p.slotPos === 'FWD' ? 2.3 : 1.0
              )
            : null;

        if (scorer) {
          scorer.goals += 1;
          if (assister) assister.assists += 1;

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

        const shooter = pickWeightedPlayer(outfieldAtk, (p) =>
          p.slotPos === 'FWD' ? 3.5 : p.slotPos === 'MID' ? 2 : 0.6
        );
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
      const cardMult = str.mentality.cardMult * str.pressing.cardMult;

      if (Math.random() < 0.88 * cardMult) {
        const eligible = team.starters.filter((p) => !p.sentOff && p.slotPos !== 'GK');
        const player = pickWeightedPlayer(eligible, (p) =>
          p.slotPos === 'DEF' ? 2.4 : p.slotPos === 'MID' ? 2.1 : 1.0
        );
        if (player) {
          if (Math.random() < 0.04) {
            player.sentOff = true;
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
            if (sideKey === 'home') liveMatch.stats.homeYellow += 1;
            else liveMatch.stats.awayYellow += 1;
            if (player.matchYellow >= 2) {
              player.sentOff = true;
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
      } else if (Math.random() < 0.18) {
        // Lesión muscular ocasional
        const eligible = team.starters.filter((p) => !p.sentOff && p.slotPos !== 'GK');
        const injuredPlayer = pickWeightedPlayer(eligible, (p) => (p.matchStamina < 60 ? 3 : 1));
        if (injuredPlayer) {
          injuredPlayer.injured = true;
          liveMatch.events.push({
            minute: min,
            type: 'injury',
            side: sideKey,
            playerId: injuredPlayer.id,
            text: `Molestia física para ${injuredPlayer.name} (${team.shortName}), termina el partido tocado.`,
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
      resolveKnockoutIfTied(liveMatch);
      liveMatch.phase = 'finished';
      liveMatch.events.push({
        minute: liveMatch.minute,
        type: 'fulltime',
        side: 'neutral',
        text: `Final del partido: ${liveMatch.home.shortName} ${liveMatch.homeGoals} - ${liveMatch.awayGoals} ${liveMatch.away.shortName}.`,
      });
      break;
    }
  }

  return liveMatch;
}

export function simulateInstantMatch(fixture, homeClub, awayClub, options = {}) {
  const match = createLiveMatch(fixture, homeClub, awayClub, options);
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
        const matchRating = clamp(
          6.4 +
            (won ? 0.6 : drew ? 0.1 : -0.4) +
            (playedInfo.goals || 0) * 0.9 +
            (playedInfo.assists || 0) * 0.5 -
            (playedInfo.sentOff ? 1.5 : 0),
          4.5,
          10
        );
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
