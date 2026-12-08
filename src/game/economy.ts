import {
  CAR_WASH_DEFAULT_PRICE,
  CAR_WASH_MAX_PRICE,
  CAR_WASH_MIN_PRICE,
  CAR_WASH_SUPPLY_COST,
  DAILY_STATION_UPKEEP_BASE,
  FUEL_DEFAULT_RETAIL_PRICE,
  FUEL_MAX_PRICE,
  FUEL_MIN_PRICE,
  FUEL_WHOLESALE_PRICE_PER_LITER,
  PRODUCT_ORDER,
  PRODUCTS,
  STAFF_MAP,
  UPGRADE_MAP,
} from './constants';
import {
  CheckoutItem,
  GameSettings,
  PersistentGameState,
  ProductId,
  ShelfState,
  StaffRole,
  UpgradeId,
} from '../types/game';

export function roundMoney(val: number): number {
  return Math.round(val * 100) / 100;
}

export function createInitialShelves(): Record<string, ShelfState> {
  return {
    shelf_1: {
      id: 'shelf_1',
      nameAz: 'Qəlyanaltı Rəfi',
      unlocked: true,
      isFridge: false,
      slots: [
        { productId: 'chips', quantity: 0, maxQuantity: 8 },
        { productId: 'chocolate', quantity: 0, maxQuantity: 8 },
      ],
    },
    shelf_2: {
      id: 'shelf_2',
      nameAz: 'İçki Rəfi',
      unlocked: true,
      isFridge: false,
      slots: [
        { productId: 'water', quantity: 0, maxQuantity: 8 },
        { productId: 'soda', quantity: 0, maxQuantity: 8 },
        { productId: 'energy', quantity: 0, maxQuantity: 8 },
      ],
    },
    shelf_3: {
      id: 'shelf_3',
      nameAz: 'Əlavə Rəf',
      unlocked: false,
      isFridge: false,
      slots: [
        { productId: 'coffee', quantity: 0, maxQuantity: 8 },
        { productId: 'sandwich', quantity: 0, maxQuantity: 8 },
        { productId: 'chips', quantity: 0, maxQuantity: 8 },
      ],
    },
    fridge_1: {
      id: 'fridge_1',
      nameAz: 'Soyuducu Vitrin',
      unlocked: false,
      isFridge: true,
      slots: [
        { productId: 'water', quantity: 0, maxQuantity: 10 },
        { productId: 'soda', quantity: 0, maxQuantity: 10 },
        { productId: 'energy', quantity: 0, maxQuantity: 10 },
      ],
    },
  };
}

export function createInitialGameState(): PersistentGameState {
  const storageStock: Record<ProductId, number> = {
    water: 6,
    soda: 6,
    chips: 6,
    chocolate: 6,
    energy: 6,
    coffee: 0,
    sandwich: 0,
  };

  const retailPrices: Record<ProductId, number> = {
    water: PRODUCTS.water.defaultRetailPrice,
    soda: PRODUCTS.soda.defaultRetailPrice,
    chips: PRODUCTS.chips.defaultRetailPrice,
    chocolate: PRODUCTS.chocolate.defaultRetailPrice,
    energy: PRODUCTS.energy.defaultRetailPrice,
    coffee: PRODUCTS.coffee.defaultRetailPrice,
    sandwich: PRODUCTS.sandwich.defaultRetailPrice,
  };

  return {
    money: 500,
    totalRevenue: 0,
    customersServed: 0,
    fuelSoldLiters: 0,
    carsWashed: 0,
    satisfaction: 75,
    level: 1,
    dayCount: 1,
    timeOfDay: 9.5,
    fuelRetailPrice: FUEL_DEFAULT_RETAIL_PRICE,
    carWashPrice: CAR_WASH_DEFAULT_PRICE,
    storageStock,
    retailPrices,
    shelves: createInitialShelves(),
    upgrades: {
      extra_shelf: false,
      refrigerator: false,
      second_pump: false,
      pump_upgrade: false,
      expand_shop: false,
      store_appearance: false,
      extra_products: false,
      car_wash: false,
      car_wash_auto: false,
      car_wash_expand: false,
    },
    staff: {
      pump_attendant: false,
      pump_attendant_2: false,
      car_washer: false,
      cashier: false,
      stocker: false,
    },
    unlockedProducts: {
      water: true,
      soda: true,
      chips: true,
      chocolate: true,
      energy: true,
      coffee: false,
      sandwich: false,
    },
    tutorialFlags: {
      restockedOnce: false,
      servedCheckoutOnce: false,
      fueledCarOnce: false,
      washedCarOnce: false,
      boughtUpgradeOnce: false,
    },
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    masterVolume: 0.7,
    muted: false,
    graphicsQuality: 'high',
    mobileControls: false,
    mouseSensitivity: 1.0,
  };
}

export function calculateProfitMargin(wholesalePrice: number, retailPrice: number): number {
  if (retailPrice <= 0) return 0;
  return roundMoney(retailPrice - wholesalePrice);
}

export function calculateDemandMultiplier(
  retailPrice: number,
  defaultRetailPrice: number,
  satisfaction: number,
  hasAppearanceUpgrade: boolean,
): number {
  const priceRatio = retailPrice / Math.max(0.1, defaultRetailPrice);
  // Stricter elasticity: fair/lower prices boost demand modestly, overpriced drops sharply
  let priceFactor = 1.0;
  if (priceRatio <= 1.0) {
    priceFactor = 1.0 + (1.0 - priceRatio) * 0.75;
  } else {
    priceFactor = Math.max(0.1, 1.0 - (priceRatio - 1.0) * 1.38);
  }
  const satFactor = 0.55 + (Math.max(0, Math.min(100, satisfaction)) / 100) * 0.6;
  const decorBonus = hasAppearanceUpgrade ? 1.1 : 1.0;
  return Math.max(0.1, Math.min(2.0, priceFactor * satFactor * decorBonus));
}

export function buyWholesaleBox(
  state: PersistentGameState,
  productId: ProductId,
  boxCount = 1,
): { ok: boolean; cost: number; errorAz?: string } {
  if (!state.unlockedProducts[productId]) {
    return { ok: false, cost: 0, errorAz: 'Bu məhsul hələ açılmayıb.' };
  }
  const def = PRODUCTS[productId];
  const safeCount = Math.max(1, Math.floor(boxCount));
  const cost = roundMoney(def.wholesalePrice * def.boxSize * safeCount);
  if (state.money < cost) {
    return { ok: false, cost, errorAz: 'Kifayət qədər pul yoxdur.' };
  }
  state.money = roundMoney(state.money - cost);
  state.storageStock[productId] = (state.storageStock[productId] || 0) + def.boxSize * safeCount;
  return { ok: true, cost };
}

export function restockShelfWithProduct(
  state: PersistentGameState,
  shelfId: string,
  productId: ProductId,
  availableCarryUnits: number,
): { added: number; remainingCarryUnits: number } {
  const shelf = state.shelves[shelfId];
  if (!shelf || !shelf.unlocked || availableCarryUnits <= 0) {
    return { added: 0, remainingCarryUnits: availableCarryUnits };
  }
  let remaining = availableCarryUnits;
  let added = 0;

  // First try matching existing product slot
  for (const slot of shelf.slots) {
    if (slot.productId === productId && slot.quantity < slot.maxQuantity && remaining > 0) {
      const space = slot.maxQuantity - slot.quantity;
      const take = Math.min(space, remaining);
      slot.quantity += take;
      remaining -= take;
      added += take;
    }
  }

  // If no matching slot had room, try empty slot or unassigned slot
  if (added === 0) {
    for (const slot of shelf.slots) {
      if ((slot.productId === null || slot.quantity === 0) && remaining > 0) {
        slot.productId = productId;
        const take = Math.min(slot.maxQuantity, remaining);
        slot.quantity = take;
        remaining -= take;
        added += take;
        break;
      }
    }
  }

  if (added > 0) {
    state.tutorialFlags.restockedOnce = true;
  }

  return { added, remainingCarryUnits: remaining };
}

export function getTotalShelfStock(state: PersistentGameState): number {
  let total = 0;
  for (const shelf of Object.values(state.shelves)) {
    if (!shelf.unlocked) continue;
    for (const slot of shelf.slots) {
      total += slot.quantity;
    }
  }
  return total;
}

export function takeRandomAvailableShelfItem(
  state: PersistentGameState,
): { productId: ProductId; unitPrice: number; shelfId: string } | null {
  const candidates: Array<{
    shelfId: string;
    slotIdx: number;
    productId: ProductId;
    weight: number;
  }> = [];

  for (const shelf of Object.values(state.shelves)) {
    if (!shelf.unlocked) continue;
    shelf.slots.forEach((slot, slotIdx) => {
      if (slot.productId && slot.quantity > 0 && state.unlockedProducts[slot.productId]) {
        const def = PRODUCTS[slot.productId];
        const retail = state.retailPrices[slot.productId] ?? def.defaultRetailPrice;
        let weight = calculateDemandMultiplier(
          retail,
          def.defaultRetailPrice,
          state.satisfaction,
          state.upgrades.store_appearance,
        );
        if (shelf.isFridge && def.category === 'drink') {
          weight *= 1.25;
        }
        candidates.push({ shelfId: shelf.id, slotIdx, productId: slot.productId, weight });
      }
    });
  }

  if (candidates.length === 0) return null;

  const totalWeight = candidates.reduce((sum, c) => sum + c.weight, 0);
  let roll = Math.random() * totalWeight;
  let picked = candidates[candidates.length - 1];
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) {
      picked = c;
      break;
    }
  }

  const slot = state.shelves[picked.shelfId].slots[picked.slotIdx];
  slot.quantity = Math.max(0, slot.quantity - 1);
  return {
    productId: picked.productId,
    unitPrice: state.retailPrices[picked.productId],
    shelfId: picked.shelfId,
  };
}

export function computeCheckoutTotal(items: CheckoutItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
}

export function completeCheckoutSale(
  state: PersistentGameState,
  items: CheckoutItem[],
  waitPenalty = 0,
): { earned: number } {
  const earned = computeCheckoutTotal(items);
  state.money = roundMoney(state.money + earned);
  state.totalRevenue = roundMoney(state.totalRevenue + earned);
  state.customersServed += 1;
  state.tutorialFlags.servedCheckoutOnce = true;

  const satDelta = Math.max(-6, 2.5 - waitPenalty);
  state.satisfaction = Math.max(10, Math.min(100, Math.round(state.satisfaction + satDelta)));
  state.level = computeBusinessLevel(state);
  return { earned };
}

export function calculateFuelSaleTotal(liters: number, pricePerLiter: number): number {
  return roundMoney(Math.max(0, liters) * Math.max(0, pricePerLiter));
}

export function completeFuelSale(
  state: PersistentGameState,
  liters: number,
): { revenue: number; profit: number } {
  const revenue = calculateFuelSaleTotal(liters, state.fuelRetailPrice);
  const wholesaleCost = roundMoney(liters * FUEL_WHOLESALE_PRICE_PER_LITER);
  // Tighter fuel margin makes progression require careful business management
  const netProfit = roundMoney(revenue - wholesaleCost * 0.72);
  state.money = roundMoney(state.money + Math.max(1, netProfit));
  state.totalRevenue = roundMoney(state.totalRevenue + revenue);
  state.fuelSoldLiters = roundMoney(state.fuelSoldLiters + liters);
  state.customersServed += 1;
  state.tutorialFlags.fueledCarOnce = true;
  state.satisfaction = Math.max(10, Math.min(100, Math.round(state.satisfaction + 1.2)));
  state.level = computeBusinessLevel(state);
  return { revenue, profit: Math.max(1, netProfit) };
}

export function calculateEffectiveCarWashPrice(state: PersistentGameState): number {
  const base = state.carWashPrice || CAR_WASH_DEFAULT_PRICE;
  return roundMoney(state.upgrades.car_wash_auto ? base * 1.25 : base);
}

export function completeCarWashSale(
  state: PersistentGameState,
): { revenue: number; profit: number } {
  const revenue = calculateEffectiveCarWashPrice(state);
  const profit = roundMoney(Math.max(2, revenue - CAR_WASH_SUPPLY_COST));
  state.money = roundMoney(state.money + profit);
  state.totalRevenue = roundMoney(state.totalRevenue + revenue);
  state.carsWashed += 1;
  state.customersServed += 1;
  state.tutorialFlags.washedCarOnce = true;
  state.satisfaction = Math.max(10, Math.min(100, Math.round(state.satisfaction + 1.5)));
  state.level = computeBusinessLevel(state);
  return { revenue, profit };
}

export function computeBusinessLevel(state: PersistentGameState): number {
  const upgradeCount = Object.values(state.upgrades).filter(Boolean).length;
  const score =
    state.totalRevenue / 560 +
    state.customersServed / 22 +
    upgradeCount * 0.65;
  const level = 1 + Math.min(9, Math.floor(score / 1.9));
  return Math.max(state.level, level);
}

export function purchaseUpgrade(
  state: PersistentGameState,
  upgradeId: UpgradeId,
): { ok: boolean; errorAz?: string } {
  if (state.upgrades[upgradeId]) {
    return { ok: false, errorAz: 'Bu təkmilləşdirmə artıq alınıb.' };
  }
  const def = UPGRADE_MAP[upgradeId];
  if (!def) {
    return { ok: false, errorAz: 'Naməlum təkmilləşdirmə.' };
  }
  if (def.unlockUpgrade && !state.upgrades[def.unlockUpgrade]) {
    const reqName = UPGRADE_MAP[def.unlockUpgrade]?.nameAz ?? 'lazımi təkmilləşdirmə';
    return { ok: false, errorAz: `Əvvəl "${reqName}" təkmilləşdirməsini açın.` };
  }
  if (state.level < def.requiredLevel) {
    return { ok: false, errorAz: `Səviyyə ${def.requiredLevel} tələb olunur.` };
  }
  if (state.money < def.price) {
    return { ok: false, errorAz: 'Kifayət qədər pul yoxdur.' };
  }

  state.money = roundMoney(state.money - def.price);
  state.upgrades[upgradeId] = true;
  state.tutorialFlags.boughtUpgradeOnce = true;

  if (upgradeId === 'extra_shelf') {
    state.shelves.shelf_3.unlocked = true;
  } else if (upgradeId === 'refrigerator') {
    state.shelves.fridge_1.unlocked = true;
  } else if (upgradeId === 'extra_products') {
    state.unlockedProducts.coffee = true;
    state.unlockedProducts.sandwich = true;
    state.storageStock.coffee += 6;
    state.storageStock.sandwich += 6;
  } else if (upgradeId === 'store_appearance') {
    state.satisfaction = Math.min(100, state.satisfaction + 8);
  }

  state.level = computeBusinessLevel(state);
  return { ok: true };
}

export function hireStaff(
  state: PersistentGameState,
  role: StaffRole,
): { ok: boolean; errorAz?: string } {
  if (state.staff[role]) {
    return { ok: false, errorAz: 'Bu işçi artıq işə götürülüb.' };
  }
  const def = STAFF_MAP[role];
  if (!def) {
    return { ok: false, errorAz: 'Naməlum işçi vəzifəsi.' };
  }
  if (def.unlockUpgrade && !state.upgrades[def.unlockUpgrade]) {
    const reqName = UPGRADE_MAP[def.unlockUpgrade]?.nameAz ?? 'lazımi təkmilləşdirmə';
    return { ok: false, errorAz: `Əvvəl "${reqName}" təkmilləşdirməsini açın.` };
  }
  if (state.money < def.hireCost) {
    return { ok: false, errorAz: 'Kifayət qədər pul yoxdur.' };
  }
  state.money = roundMoney(state.money - def.hireCost);
  state.staff[role] = true;
  return { ok: true };
}

export function fireStaff(state: PersistentGameState, role: StaffRole): boolean {
  if (!state.staff[role]) return false;
  state.staff[role] = false;
  return true;
}

export function payDailyStaffWages(state: PersistentGameState): number {
  let totalWage = 0;
  (Object.keys(state.staff) as StaffRole[]).forEach((role) => {
    if (state.staff[role]) {
      totalWage += STAFF_MAP[role].dailyWage;
    }
  });
  if (totalWage > 0) {
    state.money = Math.max(0, roundMoney(state.money - totalWage));
  }
  return totalWage;
}

export function payDailyOperatingCosts(
  state: PersistentGameState,
): { wages: number; upkeep: number; total: number } {
  const wages = payDailyStaffWages(state);
  const upkeep = DAILY_STATION_UPKEEP_BASE + Math.max(0, state.level - 1) * 10;
  state.money = Math.max(0, roundMoney(state.money - upkeep));
  return { wages, upkeep, total: roundMoney(wages + upkeep) };
}

export function findNextRestockTask(
  state: PersistentGameState,
): { shelfId: string; productId: ProductId; units: number } | null {
  for (const shelf of Object.values(state.shelves)) {
    if (!shelf.unlocked) continue;
    for (const slot of shelf.slots) {
      if (slot.quantity >= slot.maxQuantity) continue;
      if (slot.productId && state.unlockedProducts[slot.productId]) {
        const stock = state.storageStock[slot.productId] || 0;
        if (stock > 0) {
          const take = Math.min(
            PRODUCTS[slot.productId].boxSize,
            stock,
            slot.maxQuantity - slot.quantity,
          );
          if (take > 0) {
            return { shelfId: shelf.id, productId: slot.productId, units: take };
          }
        }
      }
    }
  }
  return null;
}

export function setProductRetailPrice(
  state: PersistentGameState,
  productId: ProductId,
  newPrice: number,
): number {
  const def = PRODUCTS[productId];
  const clamped = roundMoney(Math.max(def.minRetailPrice, Math.min(def.maxRetailPrice, newPrice)));
  state.retailPrices[productId] = clamped;
  return clamped;
}

export function setFuelRetailPrice(state: PersistentGameState, newPrice: number): number {
  const clamped = roundMoney(Math.max(FUEL_MIN_PRICE, Math.min(FUEL_MAX_PRICE, newPrice)));
  state.fuelRetailPrice = clamped;
  return clamped;
}

export function setCarWashPrice(state: PersistentGameState, newPrice: number): number {
  const clamped = roundMoney(Math.max(CAR_WASH_MIN_PRICE, Math.min(CAR_WASH_MAX_PRICE, newPrice)));
  state.carWashPrice = clamped;
  return clamped;
}

export function formatTimeOfDay(hours: number): string {
  const normalized = ((hours % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const CURFEW_SLEEP_HOUR = 2.0; // 02:00 late night
export const WAKE_UP_HOUR = 8.0; // 08:00 morning

export function isTimeStoppedForSleep(timeOfDay: number): boolean {
  return Math.abs(timeOfDay - CURFEW_SLEEP_HOUR) < 0.001;
}

export function canSleepNow(timeOfDay: number): boolean {
  return isTimeStoppedForSleep(timeOfDay) || timeOfDay >= 22.0 || timeOfDay < 2.05;
}

export function advanceTimeUntilCurfew(
  timeOfDay: number,
  deltaHours: number,
): { nextTime: number; hitCurfew: boolean } {
  if (isTimeStoppedForSleep(timeOfDay)) {
    return { nextTime: CURFEW_SLEEP_HOUR, hitCurfew: false };
  }
  const next = timeOfDay + Math.max(0, deltaHours);
  if (timeOfDay < CURFEW_SLEEP_HOUR && next >= CURFEW_SLEEP_HOUR) {
    return { nextTime: CURFEW_SLEEP_HOUR, hitCurfew: true };
  }
  if (next >= 24) {
    const wrapped = next - 24;
    if (wrapped >= CURFEW_SLEEP_HOUR) {
      return { nextTime: CURFEW_SLEEP_HOUR, hitCurfew: true };
    }
    return { nextTime: wrapped, hitCurfew: false };
  }
  return { nextTime: next, hitCurfew: false };
}

export function applySleepAndWakeUp(
  state: PersistentGameState,
): { wages: number; upkeep: number; total: number } {
  state.timeOfDay = WAKE_UP_HOUR;
  state.dayCount += 1;
  const costs = payDailyOperatingCosts(state);
  state.satisfaction = Math.min(100, Math.round(state.satisfaction + 2));
  return costs;
}

export function getCurrentObjectiveAz(
  state: PersistentGameState,
  waitingCheckoutCount: number,
  waitingPumpCount: number,
  waitingWashCount = 0,
): string {
  if (isTimeStoppedForSleep(state.timeOfDay)) {
    return 'Saat 02:00 oldu! Külbəyə (evə) gedib yatın (E)';
  }
  if (waitingPumpCount > 0) {
    return 'Nasosda gözləyən avtomobilə yanacaq doldurun (E)';
  }
  if (waitingWashCount > 0) {
    return 'Avtoyumada gözləyən avtomobili yuyun (E)';
  }
  if (waitingCheckoutCount > 0) {
    return 'Kassada gözləyən müştəriyə xidmət edin (E)';
  }
  if (!state.tutorialFlags.restockedOnce || getTotalShelfStock(state) < 4) {
    return 'Anbardan qutu götürün və mağaza rəflərini doldurun (E)';
  }
  if (!state.tutorialFlags.fueledCarOnce) {
    return 'Yoldan gələn avtomobillərə yanacaq doldurun';
  }
  if (!state.tutorialFlags.boughtUpgradeOnce && state.money >= 280) {
    return 'İdarəetmə panelindən (Tab) ilk təkmilləşdirməni alın';
  }
  return state.upgrades.car_wash
    ? 'Müştərilərə xidmət edin, avtoyumanı işlədin və biznesi böyüdün'
    : 'Müştərilərə xidmət edin, qazanc toplayın və biznesi böyüdün';
}

export function serializeSaveData(state: PersistentGameState): string {
  return JSON.stringify(state);
}

export function deserializeSaveData(raw: string | null): PersistentGameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistentGameState>;
    if (typeof parsed.money !== 'number' || !parsed.shelves || !parsed.upgrades) {
      return null;
    }
    const base = createInitialGameState();
    const merged: PersistentGameState = {
      ...base,
      ...parsed,
      storageStock: { ...base.storageStock, ...(parsed.storageStock || {}) },
      retailPrices: { ...base.retailPrices, ...(parsed.retailPrices || {}) },
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      staff: { ...base.staff, ...(parsed.staff || {}) },
      unlockedProducts: { ...base.unlockedProducts, ...(parsed.unlockedProducts || {}) },
      tutorialFlags: { ...base.tutorialFlags, ...(parsed.tutorialFlags || {}) },
      shelves: { ...base.shelves },
    };
    for (const key of Object.keys(base.shelves)) {
      if (parsed.shelves[key]) {
        merged.shelves[key] = {
          ...base.shelves[key],
          ...parsed.shelves[key],
          slots: parsed.shelves[key].slots || base.shelves[key].slots,
        };
      }
    }
    // Ensure product order integrity
    for (const pid of PRODUCT_ORDER) {
      if (typeof merged.storageStock[pid] !== 'number') merged.storageStock[pid] = 0;
      if (typeof merged.retailPrices[pid] !== 'number') {
        merged.retailPrices[pid] = PRODUCTS[pid].defaultRetailPrice;
      }
    }
    // Backward compatibility: older saves with car_wash_auto/expand already had car_wash
    if (merged.upgrades.car_wash_auto || merged.upgrades.car_wash_expand) {
      merged.upgrades.car_wash = true;
    }
    return merged;
  } catch {
    return null;
  }
}
