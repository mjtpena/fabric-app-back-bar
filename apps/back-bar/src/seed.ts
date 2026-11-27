/**
 * Deterministic demo seed for Back Bar.
 * Dates are computed from ctx.now; pour series use a seeded PRNG (no Math.random/Date.now).
 */
import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { ProductKind, Schema } from './model';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ProductSeed {
  name: string;
  kind: ProductKind;
  share: number;
  unitMl: number;
  serveMl: number;
  packSize: number;
  unitCost: number;
  onHand: number;
  returnable: boolean;
}

const TONIGHT_PRODUCTS: ProductSeed[] = [
  // Beer (30% mix -> 3 products summing to 100%)
  { name: 'Harbour Crisp Lager', kind: 'beer', share: 45, unitMl: 330, serveMl: 330, packSize: 24, unitCost: 2.4, onHand: 96, returnable: true }, // over-stocked!
  { name: 'Amber Pale Ale', kind: 'beer', share: 35, unitMl: 330, serveMl: 330, packSize: 24, unitCost: 2.9, onHand: 48, returnable: true },
  { name: 'Zero-Alc Pilsner', kind: 'beer', share: 20, unitMl: 330, serveMl: 330, packSize: 24, unitCost: 2.2, onHand: 24, returnable: true },
  // Wine (35% mix -> 3 products summing to 100%)
  { name: 'Marlborough Sauvignon', kind: 'wine', share: 45, unitMl: 750, serveMl: 150, packSize: 6, unitCost: 16.5, onHand: 8, returnable: false }, // will run dry before close!
  { name: 'Yarra Pinot Noir', kind: 'wine', share: 35, unitMl: 750, serveMl: 150, packSize: 6, unitCost: 19.0, onHand: 12, returnable: false },
  { name: 'Dry Provence Rose', kind: 'wine', share: 20, unitMl: 750, serveMl: 150, packSize: 6, unitCost: 17.5, onHand: 6, returnable: false },
  // Sparkling (15% mix -> 2 products)
  { name: 'Brut Cuvee NV', kind: 'sparkling', share: 70, unitMl: 750, serveMl: 125, packSize: 6, unitCost: 22.0, onHand: 12, returnable: true },
  { name: 'Prosecco Extra Dry', kind: 'sparkling', share: 30, unitMl: 750, serveMl: 125, packSize: 6, unitCost: 15.0, onHand: 6, returnable: true },
  // Spirits (20% mix -> 2 products)
  { name: 'Coastal Dry Gin', kind: 'spirit', share: 60, unitMl: 700, serveMl: 30, packSize: 6, unitCost: 42.0, onHand: 4, returnable: false },
  { name: 'Single Malt Bourbon', kind: 'spirit', share: 40, unitMl: 700, serveMl: 30, packSize: 6, unitCost: 48.0, onHand: 3, returnable: false },
  // Mixers (2 products)
  { name: 'Botanical Tonic Water', kind: 'mixer', share: 60, unitMl: 750, serveMl: 150, packSize: 12, unitCost: 3.8, onHand: 14, returnable: false },
  { name: 'Fiery Ginger Beer', kind: 'mixer', share: 40, unitMl: 750, serveMl: 150, packSize: 12, unitCost: 4.1, onHand: 10, returnable: false },
  // Soft & water (2 products)
  { name: 'Blood Orange Soda', kind: 'soft', share: 100, unitMl: 330, serveMl: 330, packSize: 24, unitCost: 1.9, onHand: 48, returnable: true },
  { name: 'Sparkling Mineral Water', kind: 'water', share: 100, unitMl: 750, serveMl: 250, packSize: 12, unitCost: 3.2, onHand: 36, returnable: true },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const admin = ctx.personas[0]!;
  const nowMs = ctx.now.getTime();
  const hourMs = 3_600_000;
  const minMs = 60_000;

  // Plan 1: "Tonight" — started 2h before ctx.now, runs 5h total (3h left), 90 guests
  const tonightStart = new Date(nowMs - 2 * hourMs).toISOString();
  const tonightEnd = new Date(nowMs + 3 * hourMs).toISOString();

  const tonight = await store.repo('BarPlan').create({
    planName: 'Tonight — Winter Courtyard Gala',
    startsAt: tonightStart,
    endsAt: tonightEnd,
    headcount: 90,
    nonDrinkerPct: 15,
    mixBeer: 30,
    mixWine: 35,
    mixSparkling: 15,
    mixSpirits: 20,
    barCount: 2,
    ownerSub: admin.sub,
    ownerName: admin.name,
  });

  const createdTonightProducts = [];
  for (const p of TONIGHT_PRODUCTS) {
    createdTonightProducts.push(
      await store.repo('Product').create({
        planId: tonight.id,
        ...p,
        ownerSub: admin.sub,
      }),
    );
  }

  // Generate exactly 61 deterministic PourLogs over the last 2 hours
  // Ensure Marlborough Sauvignon (index 3, 8 bottles = 40 serves) has heavy recent burn so it projects dry before close.
  const rng = mulberry32(527301);
  const pourEntries: Array<{ productIdx: number; minsAgo: number; serves: number }> = [
    { productIdx: 3, minsAgo: 105, serves: 4 },
    { productIdx: 3, minsAgo: 78, serves: 6 },
    { productIdx: 3, minsAgo: 26, serves: 5 },
    { productIdx: 3, minsAgo: 14, serves: 5 },
    { productIdx: 3, minsAgo: 5, serves: 4 },
  ];

  for (let i = 0; i < 56; i++) {
    let idx = Math.floor(rng() * createdTonightProducts.length);
    if (idx === 3) idx = (idx + 1) % createdTonightProducts.length;
    const minsAgo = Math.max(2, Math.min(118, Math.round(rng() * 116) + 2));
    const serves = idx <= 2 ? Math.floor(rng() * 3) + 2 : Math.floor(rng() * 3) + 1;
    pourEntries.push({ productIdx: idx, minsAgo, serves });
  }

  for (const entry of pourEntries) {
    const prod = createdTonightProducts[entry.productIdx]!;
    await store.repo('PourLog').create({
      planId: tonight.id,
      productId: prod.id,
      at: new Date(nowMs - entry.minsAgo * minMs).toISOString(),
      serves: entry.serves,
      barSub: 'demo-bartender',
      barName: 'Sam Taylor',
    });
  }

  // Plan 2: "Next week" — 140 guests, nothing ordered (onHand = 0), 1 bartender short in the first hour
  const nextWeekStart = new Date(nowMs + 7 * 24 * hourMs).toISOString();
  const nextWeekEnd = new Date(nowMs + (7 * 24 + 4) * hourMs).toISOString();

  const nextWeek = await store.repo('BarPlan').create({
    planName: 'Next Week — Client Terrace Reception',
    startsAt: nextWeekStart,
    endsAt: nextWeekEnd,
    headcount: 140,
    nonDrinkerPct: 12,
    mixBeer: 30,
    mixWine: 35,
    mixSparkling: 15,
    mixSpirits: 20,
    barCount: 2,
    ownerSub: admin.sub,
    ownerName: admin.name,
  });

  for (const p of TONIGHT_PRODUCTS.slice(0, 10)) {
    await store.repo('Product').create({
      planId: nextWeek.id,
      ...p,
      onHand: 0,
      ownerSub: admin.sub,
    });
  }
}
