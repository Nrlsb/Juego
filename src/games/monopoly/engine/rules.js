import { BOARD_SPACES, COLOR_GROUPS } from '../data/board.js';

export function isOwnableSpace(space) {
  return (
    space &&
    (space.type === 'street' ||
      space.type === 'station' ||
      space.type === 'utility')
  );
}

export function getGroupSpaces(groupId) {
  return BOARD_SPACES.filter((s) => s.type === 'street' && s.group === groupId);
}

export function hasColorMonopoly(ownerId, groupId, propertiesState) {
  if (!ownerId || !groupId) return false;
  const groupSpaces = getGroupSpaces(groupId);
  return (
    groupSpaces.length > 0 &&
    groupSpaces.every((sp) => propertiesState[sp.id]?.ownerId === ownerId)
  );
}

export function countOwnedByType(ownerId, type, propertiesState) {
  if (!ownerId) return 0;
  return BOARD_SPACES.filter(
    (sp) =>
      sp.type === type &&
      propertiesState[sp.id]?.ownerId === ownerId &&
      !propertiesState[sp.id]?.mortgaged
  ).length;
}

export function calculateRent(space, propertiesState, diceSum = 7) {
  if (!isOwnableSpace(space)) return 0;
  const prop = propertiesState[space.id];
  if (!prop || !prop.ownerId || prop.mortgaged) return 0;

  if (space.type === 'street') {
    const houses = prop.houses || 0;
    if (houses === 0) {
      const monopoly = hasColorMonopoly(prop.ownerId, space.group, propertiesState);
      return monopoly ? space.rents[0] * 2 : space.rents[0];
    }
    return space.rents[Math.min(houses, 5)];
  }

  if (space.type === 'station') {
    const count = Math.max(1, countOwnedByType(prop.ownerId, 'station', propertiesState));
    return 25 * Math.pow(2, count - 1);
  }

  if (space.type === 'utility') {
    const count = Math.max(1, countOwnedByType(prop.ownerId, 'utility', propertiesState));
    const multiplier = count >= 2 ? 10 : 4;
    return Math.max(2, diceSum) * multiplier;
  }

  return 0;
}

export function getMortgageValue(space) {
  return Math.floor((space?.price || 0) / 2);
}

export function getUnmortgageCost(space) {
  return Math.ceil(getMortgageValue(space) * 1.1);
}

export function getHouseCost(space) {
  if (!space || space.type !== 'street') return 0;
  return COLOR_GROUPS[space.group]?.houseCost || 0;
}

export function canBuildHouse(player, spaceId, propertiesState) {
  const space = BOARD_SPACES[spaceId];
  const prop = propertiesState[spaceId];
  if (!player || !space || space.type !== 'street' || !prop) return false;
  if (prop.ownerId !== player.id || prop.mortgaged) return false;
  if ((prop.houses || 0) >= 5) return false;
  if (!hasColorMonopoly(player.id, space.group, propertiesState)) return false;

  const groupSpaces = getGroupSpaces(space.group);
  if (groupSpaces.some((sp) => propertiesState[sp.id]?.mortgaged)) return false;

  const minHouses = Math.min(
    ...groupSpaces.map((sp) => propertiesState[sp.id]?.houses || 0)
  );
  if ((prop.houses || 0) > minHouses) return false;

  return player.money >= getHouseCost(space);
}

export function canSellHouse(player, spaceId, propertiesState) {
  const space = BOARD_SPACES[spaceId];
  const prop = propertiesState[spaceId];
  if (!player || !space || space.type !== 'street' || !prop) return false;
  if (prop.ownerId !== player.id || (prop.houses || 0) <= 0) return false;

  const groupSpaces = getGroupSpaces(space.group);
  const maxHouses = Math.max(
    ...groupSpaces.map((sp) => propertiesState[sp.id]?.houses || 0)
  );
  return (prop.houses || 0) === maxHouses;
}

export function canMortgage(player, spaceId, propertiesState) {
  const space = BOARD_SPACES[spaceId];
  const prop = propertiesState[spaceId];
  if (!player || !isOwnableSpace(space) || !prop) return false;
  if (prop.ownerId !== player.id || prop.mortgaged) return false;

  if (space.type === 'street') {
    const groupSpaces = getGroupSpaces(space.group);
    if (groupSpaces.some((sp) => (propertiesState[sp.id]?.houses || 0) > 0)) {
      return false;
    }
  }
  return true;
}

export function canUnmortgage(player, spaceId, propertiesState) {
  const space = BOARD_SPACES[spaceId];
  const prop = propertiesState[spaceId];
  if (!player || !isOwnableSpace(space) || !prop) return false;
  if (prop.ownerId !== player.id || !prop.mortgaged) return false;
  return player.money >= getUnmortgageCost(space);
}

export function calculateNetWorth(player, propertiesState) {
  if (!player || player.bankrupt) return 0;
  let total = player.money;

  for (const space of BOARD_SPACES) {
    const prop = propertiesState[space.id];
    if (!prop || prop.ownerId !== player.id) continue;

    if (prop.mortgaged) {
      total += getMortgageValue(space);
    } else {
      total += space.price || 0;
    }

    if (space.type === 'street' && (prop.houses || 0) > 0) {
      total += prop.houses * getHouseCost(space);
    }
  }

  return total;
}

export function countPlayerBuildings(playerId, propertiesState) {
  let houses = 0;
  let hotels = 0;
  for (const space of BOARD_SPACES) {
    const prop = propertiesState[space.id];
    if (!prop || prop.ownerId !== playerId) continue;
    const count = prop.houses || 0;
    if (count === 5) {
      hotels += 1;
    } else {
      houses += count;
    }
  }
  return { houses, hotels };
}
