import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class BarPlan {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  planName!: string;

  @date()
  startsAt!: Date;

  @date()
  endsAt!: Date;

  @int()
  headcount!: number;

  @int()
  nonDrinkerPct!: number;

  @int()
  mixBeer!: number;

  @int()
  mixWine!: number;

  @int()
  mixSparkling!: number;

  @int()
  mixSpirits!: number;

  @int()
  barCount!: number;

  @text({ max: 64 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;
}
