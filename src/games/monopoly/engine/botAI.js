import { BOARD_SPACES } from '../data/board';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  getGroupSpaces,
  getHouseCost,
  isOwnableSpace,
} from './rules';

export function decideBotBuy(player, space, propertiesState) {
  if (!player || !space || !isOwnableSpace(space)) return false;
  if (player.money < space.price) return false;

  const remaining = player.money - space.price;

  if (space.type === 'street') {
    const groupSpaces = getGroupSpaces(space.group);
    const ownedInGroup = groupSpaces.filter(
      (sp) => propertiesState[sp.id]?.ownerId === player.id
    ).length;
    // Si completa monopolio, compra casi siempre
    if (ownedInGroup + 1 === groupSpaces.length && remaining >= 40) {
      return true;
    }
  }

  if (space.type === 'station' && remaining >= 80) {
    return true;
  }

  return remaining >= 120;
}

export function decideBotJailAction(player, propertiesState) {
  if ((player.jailFreeCards || 0) > 0) {
    return 'use_card';
  }

  const unownedCount = BOARD_SPACES.filter(
    (sp) => isOwnableSpace(sp) && !propertiesState[sp.id]?.ownerId
  ).length;

  if (player.money >= 300 && unownedCount >= 4) {
    return 'pay_bail';
  }

  return 'roll_doubles';
}

export function chooseBotHouseToBuild(player, propertiesState) {
  if (!player) return null;

  const candidates = BOARD_SPACES.filter(
    (sp) =>
      sp.type === 'street' &&
      canBuildHouse(player, sp.id, propertiesState) &&
      player.money - getHouseCost(sp) >= 240
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const ha = propertiesState[a.id]?.houses || 0;
    const hb = propertiesState[b.id]?.houses || 0;
    if (ha !== hb) return ha - hb;
    return b.price - a.price;
  });

  return candidates[0];
}

export function chooseBotLiquidationStep(player, propertiesState) {
  if (!player) return null;

  const sellable = BOARD_SPACES.filter((sp) =>
    canSellHouse(player, sp.id, propertiesState)
  );
  if (sellable.length > 0) {
    return { action: 'sell_house', space: sellable[0] };
  }

  const mortgageable = BOARD_SPACES.filter((sp) =>
    canMortgage(player, sp.id, propertiesState)
  );
  if (mortgageable.length > 0) {
    mortgageable.sort((a, b) => a.price - b.price);
    return { action: 'mortgage', space: mortgageable[0] };
  }

  return null;
}
