/**
 * DataStore operations for Back Bar. Components never call the store directly.
 */
import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { limits, type BarPlan, type PourLog, type Product, type ProductKind, type Schema } from '../model';

export interface BackBarSnapshot {
  plans: BarPlan[];
  products: Product[];
  pours: PourLog[];
}

export async function listBackBarData(store: DataStore<Schema>): Promise<BackBarSnapshot> {
  const [plans, products, pours] = await Promise.all([
    store.repo('BarPlan').list(),
    store.repo('Product').list(),
    store.repo('PourLog').list(),
  ]);
  plans.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  pours.sort((a, b) => b.at.localeCompare(a.at));
  return { plans, products, pours };
}

export interface Actor {
  sub: string;
  name: string;
  isAdmin: boolean;
  role?: string | null;
}

export function actorFromPerson(me: Person, role?: string): Actor {
  return { sub: me.sub, name: me.displayName, isAdmin: me.isAdmin === true, role };
}

function assertManagerOrOwner(actor: Actor, ownerSub: string, action: string): void {
  if (!actor.isAdmin && actor.sub !== ownerSub) {
    throw new PermissionError(`Only the bar manager or an admin can ${action}.`);
  }
}

export function canEditPlan(actor: Actor, plan: BarPlan): boolean {
  return actor.isAdmin || actor.sub === plan.ownerSub;
}

export function canLogPours(actor: Actor): boolean {
  return actor.isAdmin || actor.role === 'Bar manager' || actor.role === 'Bartender' || actor.sub === 'demo-bartender';
}

export interface CreateProductInput {
  planId: string;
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

export async function createProduct(
  store: DataStore<Schema>,
  actor: Actor,
  plan: BarPlan,
  input: CreateProductInput,
): Promise<Product> {
  assertManagerOrOwner(actor, plan.ownerSub, 'add products');
  const name = input.name.trim();
  if (name.length < limits.productName.min || name.length > limits.productName.max) {
    throw new RuleError(`Product name must be ${limits.productName.min}–${limits.productName.max} characters.`);
  }
  if (input.unitMl <= 0 || input.serveMl <= 0 || input.packSize <= 0) {
    throw new RuleError('Bottle size, serve size, and pack size must be positive.');
  }
  if (input.onHand < 0 || input.unitCost < 0) {
    throw new RuleError('On-hand stock and unit cost cannot be negative.');
  }
  return store.repo('Product').create({
    planId: input.planId,
    name,
    kind: input.kind,
    share: Math.max(1, Math.min(100, Math.round(input.share))),
    unitMl: Math.round(input.unitMl),
    serveMl: Math.round(input.serveMl),
    packSize: Math.round(input.packSize),
    unitCost: Math.round(input.unitCost * 100) / 100,
    onHand: Math.max(0, Math.round(input.onHand)),
    returnable: input.returnable,
    ownerSub: plan.ownerSub,
  });
}

export async function updateProduct(
  store: DataStore<Schema>,
  actor: Actor,
  product: Product,
  patch: Partial<Pick<Product, 'name' | 'share' | 'onHand' | 'packSize' | 'unitCost' | 'returnable'>>,
): Promise<Product> {
  assertManagerOrOwner(actor, product.ownerSub, 'edit products');
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (trimmed.length < limits.productName.min || trimmed.length > limits.productName.max) {
      throw new RuleError(`Product name must be ${limits.productName.min}–${limits.productName.max} characters.`);
    }
    patch.name = trimmed;
  }
  if (patch.onHand !== undefined && patch.onHand < 0) {
    throw new RuleError('On-hand stock cannot be negative.');
  }
  return store.repo('Product').update(product.id, patch);
}

export async function updateBarPlan(
  store: DataStore<Schema>,
  actor: Actor,
  plan: BarPlan,
  patch: Partial<Pick<BarPlan, 'headcount' | 'nonDrinkerPct' | 'barCount' | 'mixBeer' | 'mixWine' | 'mixSparkling' | 'mixSpirits'>>,
): Promise<BarPlan> {
  assertManagerOrOwner(actor, plan.ownerSub, 'update the bar plan');
  const next = { ...plan, ...patch };
  const mixSum = next.mixBeer + next.mixWine + next.mixSparkling + next.mixSpirits;
  if (mixSum !== 100) {
    throw new RuleError(`Drink mix must sum to 100% (currently ${mixSum}%).`);
  }
  if (next.headcount < 1 || next.barCount < 1) {
    throw new RuleError('Headcount and bartender count must be at least 1.');
  }
  return store.repo('BarPlan').update(plan.id, patch);
}

export async function logPour(
  store: DataStore<Schema>,
  actor: Actor,
  planId: string,
  productId: string,
  serves: number,
  atIso?: string,
): Promise<PourLog> {
  if (!canLogPours(actor)) {
    throw new PermissionError('Viewers cannot log pours.');
  }
  if (serves < 1 || serves > 50) {
    throw new RuleError('Pour count must be between 1 and 50 serves.');
  }
  return store.repo('PourLog').create({
    planId,
    productId,
    at: atIso ?? new Date().toISOString(),
    serves: Math.round(serves),
    barSub: actor.sub,
    barName: actor.name,
  });
}

export function exportParSheetCsv(
  planName: string,
  rows: Array<{
    name: string;
    kind: string;
    parUnits: number;
    onHand: number;
    packSize: number;
    casesToOrder: number;
    orderUnits: number;
    unitCost: number;
    orderCost: number;
    returnable: boolean;
  }>,
): string {
  const header = [
    'Plan',
    'Product',
    'Kind',
    'Par Units',
    'On Hand',
    'Pack Size',
    'Cases to Order',
    'Order Units',
    'Unit Cost',
    'Order Cost',
    'Sale-or-Return',
  ];
  const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        esc(planName),
        esc(r.name),
        esc(r.kind),
        r.parUnits,
        r.onHand,
        r.packSize,
        r.casesToOrder,
        r.orderUnits,
        r.unitCost.toFixed(2),
        r.orderCost.toFixed(2),
        r.returnable ? 'Yes' : 'No',
      ].join(','),
    ),
  ];
  return lines.join('\n');
}
