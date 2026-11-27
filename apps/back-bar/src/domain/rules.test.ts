import { describe, expect, it } from 'vitest';

import { createMemoryStore, PermissionError } from '@x10/shared/data';
import type { Persona } from '@x10/shared/identity';

import { defs, type BarPlan, type PourLog, type Product, type Schema } from '../model';
import {
  bufferRate,
  computePlanSummary,
  computeProductLive,
  computeProductOrder,
  computeThroughput,
  cumulativeDrinksPerDrinker,
  demand,
  drinkers,
  servesForProduct,
  unitsNeededForServes,
} from './rules';
import { logPour, updateProduct } from './store';

const basePlan: BarPlan = {
  id: 'plan-1',
  planName: 'Winter Gala',
  startsAt: '2026-12-12T18:00:00.000Z',
  endsAt: '2026-12-12T21:00:00.000Z', // 3 hours
  headcount: 100,
  nonDrinkerPct: 15,
  mixBeer: 35,
  mixWine: 30,
  mixSparkling: 15,
  mixSpirits: 20,
  barCount: 2,
  ownerSub: 'demo-admin',
  ownerName: 'Alex Rivera',
};

const wineProduct: Product = {
  id: 'prod-wine',
  planId: 'plan-1',
  name: 'Pinot Noir Reserve',
  kind: 'wine',
  share: 50,
  unitMl: 750,
  serveMl: 150,
  packSize: 6,
  unitCost: 18.5,
  onHand: 0,
  returnable: false,
  ownerSub: 'demo-admin',
};

const mixerProduct: Product = {
  id: 'prod-mixer',
  planId: 'plan-1',
  name: 'Botanical Tonic',
  kind: 'mixer',
  share: 100,
  unitMl: 750,
  serveMl: 150,
  packSize: 12,
  unitCost: 4.0,
  onHand: 0,
  returnable: false,
  ownerSub: 'demo-admin',
};

const returnableBeer: Product = {
  id: 'prod-beer',
  planId: 'plan-1',
  name: 'Crisp Pilsner',
  kind: 'beer',
  share: 100,
  unitMl: 330,
  serveMl: 330,
  packSize: 24,
  unitCost: 2.5,
  onHand: 24,
  returnable: true,
  ownerSub: 'demo-admin',
};

describe('Rule 1: Demand curve & pro-rating', () => {
  it('computes drinkers and cumulative drinks for 100 guests, 15% non-drinkers, 3 hours (AC #1)', () => {
    expect(drinkers(basePlan)).toBe(85);
    // 2.0 + 1.2 + 1.0 = 4.2 drinks per drinker
    expect(cumulativeDrinksPerDrinker(3)).toBeCloseTo(4.2, 6);
    // 85 * 4.2 = 357 total alcoholic drinks
    expect(demand(basePlan, 3)).toBeCloseTo(357, 6);
  });

  it('pro-rates partial hours and clamps out-of-range hours', () => {
    expect(cumulativeDrinksPerDrinker(0)).toBe(0);
    expect(cumulativeDrinksPerDrinker(0.5)).toBeCloseTo(1.0, 6);
    expect(cumulativeDrinksPerDrinker(1.5)).toBeCloseTo(2.6, 6);
    expect(demand(basePlan, -1)).toBe(0);
    expect(demand(basePlan, 10)).toBeCloseTo(357, 6);
  });
});

describe('Rule 2 & 3: Serves to units, buffer, and whole cases', () => {
  it('computes exact serves, units, par, and whole cases for AC #1', () => {
    // 357 drinks * 30% wine * 50% share = 53.55 serves
    const serves = servesForProduct(basePlan, wineProduct, 3);
    expect(serves).toBeCloseTo(53.55, 6);
    // 750ml / 150ml = 5 serves/bottle => 10.71 bottles
    expect(unitsNeededForServes(serves, wineProduct)).toBeCloseTo(10.71, 6);

    const order = computeProductOrder(basePlan, wineProduct);
    // 10.71 * 1.10 = 11.781 -> ceil = 12 parUnits -> packSize 6 -> 2 cases (12 units)
    expect(order.bufferRate).toBe(0.1);
    expect(order.parUnits).toBe(12);
    expect(order.casesToOrder).toBe(2);
    expect(order.orderUnits).toBe(12);
    expect(order.orderCost).toBeCloseTo(222.0, 2);
  });

  it('applies 20% buffer for non-returnable mixers and 5% for returnable items', () => {
    expect(bufferRate(mixerProduct)).toBe(0.2);
    expect(bufferRate(returnableBeer)).toBe(0.05);
    expect(bufferRate(wineProduct)).toBe(0.1);
  });

  it('never orders negative cases and reduces order by onHand (AC #2)', () => {
    const withOnHand = { ...wineProduct, onHand: 8 };
    const order = computeProductOrder(basePlan, withOnHand);
    // parUnits = 12, onHand = 8 -> netUnits = 4 -> ceil(4/6) = 1 case
    expect(order.netUnits).toBe(4);
    expect(order.casesToOrder).toBe(1);

    const overStocked = { ...wineProduct, onHand: 50 };
    const zeroOrder = computeProductOrder(basePlan, overStocked);
    expect(zeroOrder.netUnits).toBe(0);
    expect(zeroOrder.casesToOrder).toBe(0);
    expect(zeroOrder.orderCost).toBe(0);
  });
});

describe('Rule 4: Throughput, queue warning, and ice', () => {
  it('flags bartender shortfall and computes ice weight', () => {
    // 85 drinkers * 2.0 / 60 = 2.833 drinks/min; 2.5 * 0.8 = 2.0/min per bartender -> ceil(2.833/2) = 2 bartenders
    const t = computeThroughput(basePlan);
    expect(t.bartendersNeeded).toBe(2);
    expect(t.bartenderShortfall).toBe(0);
    expect(t.queueWarning).toBe(false);
    // spirit serves = 357 * 0.2 = 71.4 -> ice = 0.5*100 + 0.3*71.4 = 50 + 21.42 = 71.4 kg
    expect(t.iceKg).toBeCloseTo(71.4, 1);

    const shortPlan = { ...basePlan, barCount: 1 };
    const tShort = computeThroughput(shortPlan);
    expect(tShort.bartenderShortfall).toBe(1);
    expect(tShort.queueWarning).toBe(true);
    expect(tShort.expectedQueueWaitMin).toBeGreaterThan(5);
  });
});

describe('Rule 5: Live burn & monotonic timeline', () => {
  it('projects dry-before-close from recent 30-minute pours and scrubs monotonically', () => {
    const stockedWine = { ...wineProduct, onHand: 8 }; // 40 serves
    const nowMs = new Date('2026-12-12T19:30:00.000Z').getTime(); // 1.5h in, 90 min left
    const pours: PourLog[] = [
      {
        id: 'p1',
        planId: 'plan-1',
        productId: 'prod-wine',
        at: '2026-12-12T18:30:00.000Z',
        serves: 15,
        barSub: 'demo-bartender',
        barName: 'Sam Taylor',
      },
      {
        id: 'p2',
        planId: 'plan-1',
        productId: 'prod-wine',
        at: '2026-12-12T19:15:00.000Z',
        serves: 15, // 15 serves in last 30 min -> 0.5/min; 10 serves left -> dry in 20 min (19:50 < 21:00)
        barSub: 'demo-bartender',
        barName: 'Sam Taylor',
      },
    ];
    const live = computeProductLive(basePlan, stockedWine, pours, nowMs);
    expect(live.burnStatus).toBe('dry-before-close');
    expect(live.projectedDryAtMs).not.toBeNull();
    expect(live.projectedDryAtMs!).toBeLessThan(new Date(basePlan.endsAt).getTime());

    // Monotonic timeline scrubbing
    const f0 = live.projectedRemainingFractionAt(0);
    const f1 = live.projectedRemainingFractionAt(1);
    const f2 = live.projectedRemainingFractionAt(2);
    const f3 = live.projectedRemainingFractionAt(3);
    expect(f0).toBeGreaterThanOrEqual(f1);
    expect(f1).toBeGreaterThanOrEqual(f2);
    expect(f2).toBeGreaterThanOrEqual(f3);

    const summary = computePlanSummary(basePlan, [stockedWine], pours, nowMs);
    expect(summary.dryBeforeClose).toHaveLength(1);
  });
});

describe('Domain permissions', () => {
  it('prevents a bartender from editing products while allowing pour logs (AC #4)', async () => {
    const store = createMemoryStore<Schema>(defs);
    const manager: Persona = { sub: 'demo-admin', name: 'Alex', email: 'alex@example.com', isAdmin: true, role: 'Bar manager' };
    const bartender: Persona = { sub: 'demo-bartender', name: 'Sam', email: 'sam@example.com', isAdmin: false, role: 'Bartender' };

    const created = await store.repo('Product').create({ ...wineProduct });
    await expect(updateProduct(store, bartender, created, { onHand: 99 })).rejects.toThrow(PermissionError);
    await expect(updateProduct(store, manager, created, { onHand: 10 })).resolves.toMatchObject({ onHand: 10 });

    const pour = await logPour(store, bartender, basePlan.id, created.id, 3);
    expect(pour.serves).toBe(3);
    expect(pour.barSub).toBe('demo-bartender');
  });
});
