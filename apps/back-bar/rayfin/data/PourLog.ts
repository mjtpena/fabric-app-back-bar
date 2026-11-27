import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.barSub) })
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.barSub) })
export class PourLog {
  @uuid()
  id!: string;

  @uuid()
  planId!: string;

  @uuid()
  productId!: string;

  @date()
  at!: Date;

  @int()
  serves!: number;

  @text({ max: 64 })
  barSub!: string;

  @text({ max: 100 })
  barName!: string;
}
