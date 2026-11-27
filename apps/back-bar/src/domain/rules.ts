/**
 * Pure domain rules for Back Bar.
 * All five spec rules live here with zero side effects.
 */
import type { BarPlan, PourLog, Product, ProductKind } from '../model';
import {
  BARTENDER_UTILIZATION,
  BUFFER_NON_RETURNABLE_MIXER,
  BUFFER_RETURNABLE,
  BUFFER_STANDARD,
  HOURLY,
  ICE_BAG_KG,
  ICE_KG_PER_GUEST,
  ICE_KG_PER_SPIRIT_SERVE,
  MIXER_ML_PER_SPIRIT_SERVE,
  POURS_PER_MIN,
  RATE_WINDOW_MIN,
  SOFT_WATER_SERVES_PER_GUEST_HOUR,
  TARGET_QUEUE_WAIT_MIN,
} from './config';

export type BurnStatus = 'ok' | 'dry-before-close' | 'dry';

export interface ProductOrderMetrics {
  product: Product;
  servesPerUnit: number;
  totalServes: number;
  unitsNeeded: number;
  bufferRate: number;
  parUnits: number;
  netUnits: number;
  casesToOrder: number;
  orderUnits: number;
  orderCost: number;
}

export interface ProductLiveMetrics extends ProductOrderMetrics {
  onHandServes: number;
  pouredServes: number;
  recentPoursInWindow: number;
  ratePerMin: number;
  remainingServesActual: number;
  remainingUnitsActual: number;
  projectedDryAtMs: number | null;
  burnStatus: BurnStatus;
  /** Remaining fraction (0..1) of onHand stock at a given scrubbed hour. */
  projectedRemainingFractionAt: (atHour: number) => number;
  /** Remaining units at a given scrubbed hour. */
  projectedRemainingUnitsAt: (atHour: number) => number;
}

export interface ThroughputMetrics {
  drinkers: number;
  totalHours: number;
  peakDrinksPerMin: number;
  bartendersNeeded: number;
  bartendersAssigned: number;
  bartenderShortfall: number;
  expectedQueueWaitMin: number;
  queueWarning: boolean;
  totalSpiritServes: number;
  iceKg: number;
  iceBags: number;
}

export interface PlanSummary {
  plan: BarPlan;
  throughput: ThroughputMetrics;
  products: ProductLiveMetrics[];
  totalCases: number;
  totalOrderCost: number;
  dryBeforeClose: ProductLiveMetrics[];
  dryNow: ProductLiveMetrics[];
  isLiveNight: boolean;
  elapsedHours: number;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Total duration of the bar plan in hours. */
export function durationHours(plan: BarPlan): number {
  const start = new Date(plan.startsAt).getTime();
  const end = new Date(plan.endsAt).getTime();
  return Math.max(0, (end - start) / 3_600_000);
}

/** Number of drinking guests. */
export function drinkers(plan: BarPlan): number {
  const pct = Math.max(0, Math.min(100, plan.nonDrinkerPct));
  return plan.headcount * (1 - pct / 100);
}

/** Rule 1: Cumulative drinks per drinker up to `atHour` (pro-rating any partial hour). */
export function cumulativeDrinksPerDrinker(atHour: number): number {
  if (atHour <= 0) return 0;
  let remaining = atHour;
  let total = 0;
  let idx = 0;
  while (remaining > 0) {
    const rate = HOURLY[Math.min(idx, HOURLY.length - 1)]!;
    const slice = Math.min(1, remaining);
    total += rate * slice;
    remaining -= slice;
    idx += 1;
  }
  return total;
}

/** Rule 1: Pure cumulative alcoholic drink demand at `atHour` (clamped to plan duration). */
export function demand(plan: BarPlan, atHour: number): number {
  const maxH = durationHours(plan);
  const clamped = Math.max(0, Math.min(maxH, atHour));
  return drinkers(plan) * cumulativeDrinksPerDrinker(clamped);
}

/** Mix percentage (0..100) for an alcoholic kind. */
export function kindMixPct(plan: BarPlan, kind: ProductKind): number {
  switch (kind) {
    case 'beer':
      return plan.mixBeer;
    case 'wine':
      return plan.mixWine;
    case 'sparkling':
      return plan.mixSparkling;
    case 'spirit':
      return plan.mixSpirits;
    default:
      return 0;
  }
}

/** Rule 2: Cumulative serves required for a product up to `atHour`. */
export function servesForProduct(plan: BarPlan, product: Product, atHour: number): number {
  const maxH = durationHours(plan);
  const h = Math.max(0, Math.min(maxH, atHour));
  const shareFrac = Math.max(0, product.share) / 100;

  if (product.kind === 'beer' || product.kind === 'wine' || product.kind === 'sparkling' || product.kind === 'spirit') {
    const totalDrinks = demand(plan, h);
    return totalDrinks * (kindMixPct(plan, product.kind) / 100) * shareFrac;
  }
  if (product.kind === 'mixer') {
    const spiritServes = demand(plan, h) * (plan.mixSpirits / 100);
    return spiritServes * shareFrac;
  }
  // soft & water: 0.25 × headcount serves per hour, split by product share
  return SOFT_WATER_SERVES_PER_GUEST_HOUR * plan.headcount * h * shareFrac;
}

/** Rule 2: Convert serves to bottle/unit count. */
export function unitsNeededForServes(serves: number, product: Product): number {
  if (product.unitMl <= 0) return 0;
  const mlPerServe = product.kind === 'mixer' ? MIXER_ML_PER_SPIRIT_SERVE : product.serveMl;
  return (serves * mlPerServe) / product.unitMl;
}

/** Rule 3: Buffer rate for a product. */
export function bufferRate(product: Product): number {
  if (product.returnable) return BUFFER_RETURNABLE;
  if (product.kind === 'mixer') return BUFFER_NON_RETURNABLE_MIXER;
  return BUFFER_STANDARD;
}

/** Rule 3: Par, whole cases to order, and order cost for one product. */
export function computeProductOrder(plan: BarPlan, product: Product): ProductOrderMetrics {
  const totalH = durationHours(plan);
  const totalServes = servesForProduct(plan, product, totalH);
  const unitsNeeded = unitsNeededForServes(totalServes, product);
  const buf = bufferRate(product);
  const parUnits = Math.ceil(unitsNeeded * (1 + buf));
  const netUnits = Math.max(0, parUnits - Math.max(0, product.onHand));
  const pack = Math.max(1, product.packSize);
  const casesToOrder = netUnits === 0 ? 0 : Math.ceil(netUnits / pack);
  const orderUnits = casesToOrder * pack;
  const orderCost = round2(orderUnits * product.unitCost);
  const mlPerServe = product.kind === 'mixer' ? MIXER_ML_PER_SPIRIT_SERVE : product.serveMl;
  const servesPerUnit = mlPerServe > 0 ? product.unitMl / mlPerServe : 1;

  return {
    product,
    servesPerUnit,
    totalServes,
    unitsNeeded,
    bufferRate: buf,
    parUnits,
    netUnits,
    casesToOrder,
    orderUnits,
    orderCost,
  };
}

/** Rule 4: First-hour throughput, bartender count, queue wait, and ice plan. */
export function computeThroughput(plan: BarPlan): ThroughputMetrics {
  const totalH = durationHours(plan);
  const d = drinkers(plan);
  const firstHourDrinks = d * HOURLY[0]!;
  const peakDrinksPerMin = firstHourDrinks / 60;
  const capacityPerBartender = POURS_PER_MIN * BARTENDER_UTILIZATION;
  const bartendersNeeded = peakDrinksPerMin <= 0 ? 1 : Math.ceil(peakDrinksPerMin / capacityPerBartender);
  const bartendersAssigned = Math.max(1, plan.barCount);
  const bartenderShortfall = Math.max(0, bartendersNeeded - bartendersAssigned);
  const totalCapacity = bartendersAssigned * capacityPerBartender;
  const utilizationRatio = totalCapacity > 0 ? peakDrinksPerMin / totalCapacity : 2;
  const expectedQueueWaitMin =
    bartenderShortfall === 0
      ? round1(Math.max(1.2, Math.min(TARGET_QUEUE_WAIT_MIN - 0.5, utilizationRatio * 3.8)))
      : round1(TARGET_QUEUE_WAIT_MIN + bartenderShortfall * 3.2 + Math.max(0, utilizationRatio - 1) * 4);
  const queueWarning = bartenderShortfall > 0;

  const totalSpiritServes = demand(plan, totalH) * (plan.mixSpirits / 100);
  const iceKg = round1(ICE_KG_PER_GUEST * plan.headcount + ICE_KG_PER_SPIRIT_SERVE * totalSpiritServes);
  const iceBags = Math.ceil(iceKg / ICE_BAG_KG);

  return {
    drinkers: d,
    totalHours: totalH,
    peakDrinksPerMin: round2(peakDrinksPerMin),
    bartendersNeeded,
    bartendersAssigned,
    bartenderShortfall,
    expectedQueueWaitMin,
    queueWarning,
    totalSpiritServes: round1(totalSpiritServes),
    iceKg,
    iceBags,
  };
}

/** Rule 5: Live burn projection for one product given PourLogs and current time. */
export function computeProductLive(
  plan: BarPlan,
  product: Product,
  pours: PourLog[],
  nowMs: number,
): ProductLiveMetrics {
  const order = computeProductOrder(plan, product);
  const startMs = new Date(plan.startsAt).getTime();
  const endMs = new Date(plan.endsAt).getTime();
  const productPours = pours.filter((p) => p.productId === product.id && p.planId === plan.id);

  const pouredServes = productPours.reduce((sum, p) => sum + p.serves, 0);
  const windowStart = nowMs - RATE_WINDOW_MIN * 60_000;
  const recentPoursInWindow = productPours
    .filter((p) => {
      const t = new Date(p.at).getTime();
      return t >= windowStart && t <= nowMs;
    })
    .reduce((sum, p) => sum + p.serves, 0);

  const onHandServes = Math.max(0, product.onHand) * order.servesPerUnit;
  const remainingServesActual = Math.max(0, onHandServes - pouredServes);
  const remainingUnitsActual = order.servesPerUnit > 0 ? remainingServesActual / order.servesPerUnit : 0;
  const ratePerMin = recentPoursInWindow / RATE_WINDOW_MIN;

  let projectedDryAtMs: number | null = null;
  let burnStatus: BurnStatus = 'ok';

  if (product.onHand > 0 && remainingServesActual <= 0) {
    burnStatus = 'dry';
    projectedDryAtMs = nowMs;
  } else if (ratePerMin > 0 && nowMs >= startMs && nowMs < endMs) {
    const minsToDry = remainingServesActual / ratePerMin;
    const dryAt = nowMs + minsToDry * 60_000;
    if (dryAt < endMs) {
      burnStatus = 'dry-before-close';
      projectedDryAtMs = dryAt;
    }
  } else if (product.onHand > 0 && order.unitsNeeded > product.onHand && nowMs >= startMs && nowMs < endMs) {
    // Fallback curve-based dry projection if no pours in the last 30 min yet
    const totalH = durationHours(plan);
    let dryHour: number | null = null;
    for (let step = 1; step <= 60; step++) {
      const h = (totalH * step) / 60;
      if (servesForProduct(plan, product, h) >= onHandServes) {
        dryHour = h;
        break;
      }
    }
    if (dryHour !== null) {
      projectedDryAtMs = startMs + dryHour * 3_600_000;
      burnStatus = projectedDryAtMs <= nowMs ? 'dry' : 'dry-before-close';
    }
  }

  const baseStockUnits = product.onHand > 0 ? product.onHand : order.parUnits;
  const projectedRemainingUnitsAt = (atHour: number): number => {
    const usedUnits = unitsNeededForServes(servesForProduct(plan, product, atHour), product);
    return Math.max(0, baseStockUnits - usedUnits);
  };
  const projectedRemainingFractionAt = (atHour: number): number => {
    if (baseStockUnits <= 0) return 0;
    return Math.max(0, Math.min(1, projectedRemainingUnitsAt(atHour) / baseStockUnits));
  };

  return {
    ...order,
    onHandServes,
    pouredServes,
    recentPoursInWindow,
    ratePerMin,
    remainingServesActual,
    remainingUnitsActual,
    projectedDryAtMs,
    burnStatus,
    projectedRemainingFractionAt,
    projectedRemainingUnitsAt,
  };
}

/** Full summary for a plan at `nowMs`. */
export function computePlanSummary(
  plan: BarPlan,
  products: Product[],
  pours: PourLog[],
  nowMs: number,
): PlanSummary {
  const planProducts = products.filter((p) => p.planId === plan.id);
  const throughput = computeThroughput(plan);
  const liveProducts = planProducts.map((p) => computeProductLive(plan, p, pours, nowMs));
  const totalCases = liveProducts.reduce((s, p) => s + p.casesToOrder, 0);
  const totalOrderCost = round2(liveProducts.reduce((s, p) => s + p.orderCost, 0));
  const dryBeforeClose = liveProducts.filter((p) => p.burnStatus === 'dry-before-close');
  const dryNow = liveProducts.filter((p) => p.burnStatus === 'dry');
  const startMs = new Date(plan.startsAt).getTime();
  const endMs = new Date(plan.endsAt).getTime();
  const isLiveNight = nowMs >= startMs && nowMs <= endMs;
  const elapsedHours = Math.max(0, Math.min(throughput.totalHours, (nowMs - startMs) / 3_600_000));

  return {
    plan,
    throughput,
    products: liveProducts,
    totalCases,
    totalOrderCost,
    dryBeforeClose,
    dryNow,
    isLiveNight,
    elapsedHours,
  };
}

/** Format a timestamp as HH:MM (24-hour local). */
export function formatClock(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
