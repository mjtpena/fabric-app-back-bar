import { useState } from 'react';

import { AppShell } from '@x10/shared/runtime';
import { Badge, Button, DataState, InlineError, PageHeader, Section, Stat, StatStrip } from '@x10/shared/ui';

import { formatClock } from '../domain/rules';
import { canLogPours, logPour } from '../domain/store';
import { useBackBar } from '../domain/useBackBar';

export function SpeedRailPage() {
  const { loading, error, reload, store, user, activePlan, summary } = useBackBar(5000);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pourErr, setPourErr] = useState<string | null>(null);

  const allowed = canLogPours(user);

  async function handlePour(productId: string, serves: number) {
    if (!activePlan) return;
    setBusyId(productId);
    setPourErr(null);
    try {
      await logPour(store, user, activePlan.id, productId, serves);
      await reload();
    } catch (e) {
      setPourErr(e instanceof Error ? e.message : 'Could not log pour');
    } finally {
      setBusyId(null);
    }
  }

  const totalPoured = summary ? summary.products.reduce((s, p) => s + p.pouredServes, 0) : 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader title="Speed Rail" />

        {pourErr && <InlineError error={pourErr} />}

        <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
          {(s) => s && (
            <>
              <StatStrip>
                <Stat label="Pours logged" value={<span data-testid="speed-rail-total-pours">{totalPoured}</span>} />
                <Stat label="Dry alerts" value={String(s.dryNow.length + s.dryBeforeClose.length)} />
                <Stat label="Bartender" value={user.name} hint={user.role ?? 'Staff'} />
              </StatStrip>

              <Section title="Tap to log pours">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {s.products.map((item) => {
                    const isDry = item.burnStatus === 'dry' || item.burnStatus === 'dry-before-close';
                    return (
                      <div
                        key={item.product.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                        data-testid={`rail-card-${item.product.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-fg">{item.product.name}</div>
                            <div className="font-mono text-xs text-muted">
                              {Math.round(item.remainingServesActual)} serves left · {item.pouredServes} poured
                            </div>
                          </div>
                          {isDry ? (
                            <Badge tone="warn">
                              {item.burnStatus === 'dry'
                                ? 'Dry'
                                : `Dry ${item.projectedDryAtMs ? formatClock(item.projectedDryAtMs) : ''}`}
                            </Badge>
                          ) : (
                            <Badge tone="ok">OK</Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            className="min-h-[44px] flex-1"
                            variant="secondary"
                            disabled={!allowed || busyId === item.product.id}
                            onClick={() => handlePour(item.product.id, 1)}
                            aria-label={`Pour +1 ${item.product.name}`}
                          >
                            +1 serve
                          </Button>
                          <Button
                            className="min-h-[44px] flex-1"
                            disabled={!allowed || busyId === item.product.id}
                            onClick={() => handlePour(item.product.id, 5)}
                            aria-label={`Pour +5 ${item.product.name}`}
                          >
                            +5 serves
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
