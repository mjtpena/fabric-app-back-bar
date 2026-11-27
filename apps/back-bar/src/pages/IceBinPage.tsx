import { AppShell } from '@x10/shared/runtime';
import { Badge, DataState, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import { CASES_PER_SHELF, ICE_BAG_KG, ICE_KG_PER_GUEST, ICE_KG_PER_SPIRIT_SERVE, POURS_PER_MIN } from '../domain/config';
import { useBackBar } from '../domain/useBackBar';

export function IceBinPage() {
  const { loading, error, reload, summary } = useBackBar();

  const chilledCases = summary
    ? summary.products
        .filter((p) => ['beer', 'wine', 'sparkling', 'mixer', 'soft', 'water'].includes(p.product.kind))
        .reduce((s, p) => s + Math.ceil((p.product.onHand + p.orderUnits) / Math.max(1, p.product.packSize)), 0)
    : 0;
  const coldRoomShelves = Math.max(1, Math.ceil(chilledCases / CASES_PER_SHELF));

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader title="Ice Bin" />

        <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
          {(s) => s && (
            <>
              <StatStrip>
                <Stat label="Total ice" value={`${s.throughput.iceKg} kg`} hint={`${s.throughput.iceBags} × ${ICE_BAG_KG} kg bags`} />
                <Stat label="Cold-room shelves" value={String(coldRoomShelves)} hint={`${chilledCases} chilled cases`} />
                <Stat
                  label="First-hour bartenders"
                  value={`${s.throughput.bartendersAssigned} / ${s.throughput.bartendersNeeded}`}
                  hint={s.throughput.queueWarning ? `${s.throughput.bartenderShortfall} short` : 'Covered'}
                />
                <Stat label="Expected wait" value={`${s.throughput.expectedQueueWaitMin} min`} />
              </StatStrip>

              <Section title="Ice & cold-room breakdown">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-fg">Ice formula</span>
                      <Badge tone="neutral">{s.throughput.iceKg} kg</Badge>
                    </div>
                    <div className="font-mono text-xs text-muted">
                      {ICE_KG_PER_GUEST} kg × {s.plan.headcount} guests = {(ICE_KG_PER_GUEST * s.plan.headcount).toFixed(1)} kg
                    </div>
                    <div className="font-mono text-xs text-muted">
                      + {ICE_KG_PER_SPIRIT_SERVE} kg × {s.throughput.totalSpiritServes} spirit serves ={' '}
                      {(ICE_KG_PER_SPIRIT_SERVE * s.throughput.totalSpiritServes).toFixed(1)} kg
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-fg">First-hour queue model</span>
                      <Badge tone={s.throughput.queueWarning ? 'warn' : 'ok'}>
                        {s.throughput.queueWarning ? 'Queue warning' : 'Under 5 min'}
                      </Badge>
                    </div>
                    <div className="font-mono text-xs text-muted">
                      Peak demand: {s.throughput.peakDrinksPerMin} drinks/min ({s.throughput.drinkers.toFixed(0)} drinkers × 2.0/hr)
                    </div>
                    <div className="font-mono text-xs text-muted">
                      Capacity: {POURS_PER_MIN} pours/min × 80% utilisation = 2.0 drinks/min per bartender
                    </div>
                  </div>
                </div>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
