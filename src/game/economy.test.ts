import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buyWholesaleBox,
  calculateDemandMultiplier,
  calculateFuelSaleTotal,
  calculateProfitMargin,
  completeCarWashSale,
  completeCheckoutSale,
  completeFuelSale,
  createInitialGameState,
  deserializeSaveData,
  findNextRestockTask,
  fireStaff,
  formatTimeOfDay,
  hireStaff,
  payDailyOperatingCosts,
  payDailyStaffWages,
  purchaseUpgrade,
  restockShelfWithProduct,
  serializeSaveData,
  setCarWashPrice,
  setFuelRetailPrice,
  setProductRetailPrice,
  takeRandomAvailableShelfItem,
} from './economy';
import { buildStaticColliders, resolveCircleCollisions } from './collision';
import { WORLD_BOUNDS } from './constants';

test('initial game state starts with $500, level 1, and 5 unlocked initial products', () => {
  const state = createInitialGameState();
  assert.equal(state.money, 500);
  assert.equal(state.level, 1);
  assert.equal(state.carWashPrice, 14);
  assert.equal(state.unlockedProducts.water, true);
  assert.equal(state.unlockedProducts.soda, true);
  assert.equal(state.unlockedProducts.chips, true);
  assert.equal(state.unlockedProducts.chocolate, true);
  assert.equal(state.unlockedProducts.energy, true);
  assert.equal(state.unlockedProducts.coffee, false);
  assert.equal(state.unlockedProducts.sandwich, false);
});

test('wholesale ordering deducts money and adds box units to storage', () => {
  const state = createInitialGameState();
  const initialMoney = state.money;
  const result = buyWholesaleBox(state, 'water', 2); // 0.45 * 6 * 2 = 5.40
  assert.equal(result.ok, true);
  assert.equal(result.cost, 5.4);
  assert.equal(state.money, initialMoney - 5.4);
  assert.equal(state.storageStock.water, 18);

  // Ordering locked product fails
  const locked = buyWholesaleBox(state, 'coffee', 1);
  assert.equal(locked.ok, false);
});

test('restocking shelf moves carried units onto shelf and allows customer purchase', () => {
  const state = createInitialGameState();
  const res = restockShelfWithProduct(state, 'shelf_1', 'chips', 6);
  assert.equal(res.added, 6);
  assert.equal(res.remainingCarryUnits, 0);
  assert.equal(state.tutorialFlags.restockedOnce, true);

  const picked = takeRandomAvailableShelfItem(state);
  assert.ok(picked);
  assert.equal(picked.productId, 'chips');

  const sale = completeCheckoutSale(state, [
    { productId: picked.productId, quantity: 1, unitPrice: picked.unitPrice },
  ]);
  assert.equal(sale.earned, picked.unitPrice);
  assert.equal(state.money, 500 + picked.unitPrice);
  assert.equal(state.customersServed, 1);
});

test('demand elasticity responds to retail pricing and satisfaction', () => {
  const lowPriceDemand = calculateDemandMultiplier(1.0, 2.0, 80, false);
  const fairPriceDemand = calculateDemandMultiplier(2.0, 2.0, 80, false);
  const highPriceDemand = calculateDemandMultiplier(4.0, 2.0, 80, false);

  assert.ok(lowPriceDemand > fairPriceDemand);
  assert.ok(fairPriceDemand > highPriceDemand);
  assert.equal(calculateProfitMargin(0.85, 2.0), 1.15);

  const state = createInitialGameState();
  const clampedHigh = setProductRetailPrice(state, 'water', 99);
  assert.equal(clampedHigh, 3.0);
  const clampedFuel = setFuelRetailPrice(state, 0.2);
  assert.equal(clampedFuel, 1.15);
  const clampedWash = setCarWashPrice(state, 99);
  assert.equal(clampedWash, 24.0);
});

test('fuel sale calculates tighter profit margin and updates revenue and liters sold', () => {
  const state = createInitialGameState();
  assert.equal(calculateFuelSaleTotal(10, 1.6), 16);
  const result = completeFuelSale(state, 20);
  assert.equal(result.revenue, 32);
  assert.ok(result.profit > 0 && result.profit < 20);
  assert.equal(state.fuelSoldLiters, 20);
  assert.equal(state.tutorialFlags.fueledCarOnce, true);
  // Harder level curve keeps level at 1 after single $32 sale
  assert.equal(state.level, 1);
});

test('upgrades enforce harder level/cash requirements and unlock world features', () => {
  const state = createInitialGameState();
  // Level 2 upgrade rejected at level 1
  const blocked = purchaseUpgrade(state, 'refrigerator');
  assert.equal(blocked.ok, false);

  // Level 1 upgrade succeeds ($280 -> $220 remaining), does NOT jump level alone
  const shelfBuy = purchaseUpgrade(state, 'extra_shelf');
  assert.equal(shelfBuy.ok, true);
  assert.equal(state.upgrades.extra_shelf, true);
  assert.equal(state.shelves.shelf_3.unlocked, true);
  assert.equal(state.money, 220);
  assert.equal(state.level, 1);
});

test('save serialization round-trips state cleanly', () => {
  const state = createInitialGameState();
  state.money = 842.5;
  state.level = 3;
  state.carsWashed = 4;
  state.upgrades.extra_shelf = true;
  const raw = serializeSaveData(state);
  const restored = deserializeSaveData(raw);
  assert.ok(restored);
  assert.equal(restored.money, 842.5);
  assert.equal(restored.level, 3);
  assert.equal(restored.carsWashed, 4);
  assert.equal(restored.upgrades.extra_shelf, true);
  assert.equal(formatTimeOfDay(9.5), '09:30');
});

test('collision resolution keeps player outside walls and inside bounds', () => {
  const colliders = buildStaticColliders({
    extra_shelf: false,
    refrigerator: false,
    second_pump: false,
    expand_shop: false,
    car_wash_expand: true,
  });

  // Push against store front-left wall (z = -2.75..-2.25, x = -6.6..-1.25)
  const res = resolveCircleCollisions(-3.0, -2.1, 0.45, colliders, WORLD_BOUNDS);
  assert.ok(res.z >= -1.8, `Expected player pushed outside wall, got z=${res.z}`);

  // Walking through open doorway at x=0, z=-2.5 should NOT be blocked
  const door = resolveCircleCollisions(0, -2.5, 0.45, colliders, WORLD_BOUNDS);
  assert.equal(door.x, 0);
  assert.equal(door.z, -2.5);
});

test('staff hiring, firing, daily operating costs, and stocker task lookup work properly', () => {
  const state = createInitialGameState();
  // Starting cash is $500 -> hiring stocker ($340) succeeds, leaves $160
  const hire1 = hireStaff(state, 'stocker');
  assert.equal(hire1.ok, true);
  assert.equal(state.staff.stocker, true);
  assert.equal(state.money, 160);

  // Duplicate hire rejected
  const dup = hireStaff(state, 'stocker');
  assert.equal(dup.ok, false);

  // Insufficient funds for pump attendant ($420 > $160)
  const poor = hireStaff(state, 'pump_attendant');
  assert.equal(poor.ok, false);

  // Stocker finds an empty shelf slot matching storage stock
  const task = findNextRestockTask(state);
  assert.ok(task);
  assert.equal(task.units, 6);

  // Daily wage ($35) + station upkeep ($28) = $63
  const costs = payDailyOperatingCosts(state);
  assert.equal(costs.wages, 35);
  assert.equal(costs.upkeep, 28);
  assert.equal(costs.total, 63);
  assert.equal(state.money, 97);

  // Firing removes worker
  assert.equal(fireStaff(state, 'stocker'), true);
  assert.equal(state.staff.stocker, false);
});

test('second pump attendant requires second_pump upgrade and has separate cost and wage', () => {
  const state = createInitialGameState();
  state.money = 1400;
  state.level = 3;

  // Locked before second_pump upgrade
  const lockedRes = hireStaff(state, 'pump_attendant_2');
  assert.equal(lockedRes.ok, false);
  assert.equal(state.staff.pump_attendant_2, false);

  // Unlock second_pump ($720 -> $680 remaining)
  const upgRes = purchaseUpgrade(state, 'second_pump');
  assert.equal(upgRes.ok, true);
  assert.equal(state.upgrades.second_pump, true);

  // Now hiring pump_attendant_2 ($480 -> $200 remaining) succeeds
  const hire2 = hireStaff(state, 'pump_attendant_2');
  assert.equal(hire2.ok, true);
  assert.equal(state.staff.pump_attendant_2, true);
  assert.equal(state.money, 200);

  // Daily wage deducts $50
  const wage = payDailyStaffWages(state);
  assert.equal(wage, 50);
  assert.equal(state.money, 150);
});

test('car wash sale, auto bonus, expansion upgrade, and car_washer worker work properly', () => {
  const state = createInitialGameState();
  state.money = 1800;
  state.level = 3;

  // Base wash at $14 -> profit = 14 - 3.5 = $10.50
  const wash1 = completeCarWashSale(state);
  assert.equal(wash1.revenue, 14);
  assert.equal(wash1.profit, 10.5);
  assert.equal(state.carsWashed, 1);
  assert.equal(state.tutorialFlags.washedCarOnce, true);

  // Hire car_washer ($400)
  const hireWasher = hireStaff(state, 'car_washer');
  assert.equal(hireWasher.ok, true);
  assert.equal(state.staff.car_washer, true);

  // Buy car_wash_auto ($540) and car_wash_expand ($780)
  assert.equal(purchaseUpgrade(state, 'car_wash_auto').ok, true);
  assert.equal(purchaseUpgrade(state, 'car_wash_expand').ok, true);

  // Wash after auto upgrade gets +25% revenue ($17.50 -> $14.00 profit)
  const wash2 = completeCarWashSale(state);
  assert.equal(wash2.revenue, 17.5);
  assert.equal(wash2.profit, 14);
  assert.equal(state.carsWashed, 2);
});


