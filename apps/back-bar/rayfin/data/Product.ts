import { boolean, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Product {
  @uuid()
  id!: string;

  @uuid()
  planId!: string;

  @text({ min: 3, max: 60 })
  name!: string;

  @set('beer', 'wine', 'sparkling', 'spirit', 'mixer', 'soft', 'water')
  kind!: 'beer' | 'wine' | 'sparkling' | 'spirit' | 'mixer' | 'soft' | 'water';

  @int()
  share!: number;

  @int()
  unitMl!: number;

  @int()
  serveMl!: number;

  @int()
  packSize!: number;

  @decimal()
  unitCost!: number;

  @int()
  onHand!: number;

  @boolean()
  returnable!: boolean;

  @text({ max: 64 })
  ownerSub!: string;
}
