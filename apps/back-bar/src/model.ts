/**
 * App data types and runtime entity definitions. Keep in step with rayfin/data/*.ts.
 */
import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export const limits = {
  planName: { min: 3, max: 80 },
  productName: { min: 3, max: 60 },
  ownerSub: { max: 64 },
  ownerName: { max: 100 },
} as const;

export type ProductKind = 'beer' | 'wine' | 'sparkling' | 'spirit' | 'mixer' | 'soft' | 'water';

export const PRODUCT_KINDS: readonly ProductKind[] = [
  'beer',
  'wine',
  'sparkling',
  'spirit',
  'mixer',
  'soft',
  'water',
] as const;

export interface BarPlan {
  id: string;
  planName: string;
  startsAt: string;
  endsAt: string;
  headcount: number;
  nonDrinkerPct: number;
  mixBeer: number;
  mixWine: number;
  mixSparkling: number;
  mixSpirits: number;
  barCount: number;
  ownerSub: string;
  ownerName: string;
}

export interface Product {
  id: string;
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
  ownerSub: string;
}

export interface PourLog {
  id: string;
  planId: string;
  productId: string;
  at: string;
  serves: number;
  barSub: string;
  barName: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  BarPlan: BarPlan;
  Product: Product;
  PourLog: PourLog;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  BarPlan: {
    name: 'BarPlan',
    fields: {
      id: 'uuid',
      planName: 'text',
      startsAt: 'date',
      endsAt: 'date',
      headcount: 'int',
      nonDrinkerPct: 'int',
      mixBeer: 'int',
      mixWine: 'int',
      mixSparkling: 'int',
      mixSpirits: 'int',
      barCount: 'int',
      ownerSub: 'text',
      ownerName: 'text',
    },
  },
  Product: {
    name: 'Product',
    fields: {
      id: 'uuid',
      planId: 'uuid',
      name: 'text',
      kind: 'set',
      share: 'int',
      unitMl: 'int',
      serveMl: 'int',
      packSize: 'int',
      unitCost: 'decimal',
      onHand: 'int',
      returnable: 'bool',
      ownerSub: 'text',
    },
  },
  PourLog: {
    name: 'PourLog',
    fields: {
      id: 'uuid',
      planId: 'uuid',
      productId: 'uuid',
      at: 'date',
      serves: 'int',
      barSub: 'text',
      barName: 'text',
    },
  },
};
