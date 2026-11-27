import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  useHotkeys,
  ViewAsSwitch,
  ViewToggle,
  type TodayItem,
} from '@x10/shared/ui';

import { BackBarShelf, type BackBarLens } from '../components/BackBarShelf';
import { formatClock } from '../domain/rules';
import { useBackBar } from '../domain/useBackBar';

const LENSES: Array<{ value: BackBarLens; label: string; key: string }> = [
  { value: 'remaining', label: 'Remaining', key: '1' },
  { value: 'par', label: 'Par vs on hand', key: '2' },
  { value: 'cost', label: 'Cost', key: '3' },
  { value: 'kind', label: 'Kind', key: '4' },
  { value: 'burn', label: 'Burn risk', key: '5' },
];

const VIEW_ROLES = [
  { value: 'manager' as const, label: 'Bar manager' },
  { value: 'bartender' as const, label: 'Bartender' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { loading, error, reload, plans, activePlan, setSelectedPlanId, summary } = useBackBar();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BackBarLens>('remaining');
  const [viewRole, setViewRole] = useState<'manager' | 'bartender'>('manager');
  const [scrubHour, setScrubHour] = useState<number>(2);
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);

  useHotkeys({
    '1': () => setLens('remaining'),
    '2': () => setLens('par'),
    '3': () => setLens('cost'),
    '4': () => setLens('kind'),
    '5': () => setLens('burn'),
    v: () => setViewRole((r) => (r === 'manager' ? 'bartender' : 'manager')),
  });

  const todayItems: TodayItem[] = useMemo(() => {
    if (!summary) return [];
    const items: TodayItem[] = [];

    const urgentDry = [...summary.dryNow, ...summary.dryBeforeClose].sort(
      (a, b) => (a.projectedDryAtMs ?? Infinity) - (b.projectedDryAtMs ?? Infinity),
    );
    for (const dry of urgentDry.slice(0, 2)) {
      const clockStr = dry.projectedDryAtMs ? formatClock(dry.projectedDryAtMs) : 'soon';
      items.push({
        id: `dry-${dry.product.id}`,
        title: `${dry.product.name} runs dry ${dry.burnStatus === 'dry' ? 'now' : `~${clockStr}`}`,
        meta: `${Math.round(dry.remainingServesActual)} serves left · ${(dry.ratePerMin * 60).toFixed(0)}/hr burn`,
        severity: dry.burnStatus === 'dry' ? 'bad' : 'warn',
        onClick: () => {
          setView('stage');
          setFocusedProductId(dry.product.id);
        },
      });
    }

    if (summary.throughput.queueWarning) {
      items.push({
        id: 'short-bartenders',
        title: `${summary.throughput.bartenderShortfall} bartender short in hour 1`,
        meta: `Queue ~${summary.throughput.expectedQueueWaitMin} min (${summary.throughput.bartendersAssigned}/${summary.throughput.bartendersNeeded} staffed)`,
        severity: 'warn',
        onClick: () => navigate('/ice-bin'),
      });
    }

    if (summary.totalCases > 0) {
      items.push({
        id: 'order-cutoff',
        title: `${summary.totalCases} cases to order ($${summary.totalOrderCost.toFixed(0)})`,
        meta: 'Whole cases rounded up with safety buffer',
        severity: 'info',
        onClick: () => navigate('/par-sheet'),
      });
    }

    items.push({
      id: 'ice-plan',
      title: `${summary.throughput.iceKg} kg ice (${summary.throughput.iceBags} × 5 kg bags)`,
      meta: `${summary.plan.headcount} guests · ${summary.throughput.totalSpiritServes} spirit serves`,
      severity: 'info',
      onClick: () => navigate('/ice-bin'),
    });

    return items.slice(0, 5);
  }, [summary, navigate]);

  const focusedProduct = useMemo(
    () => summary?.products.find((p) => p.product.id === focusedProductId) ?? null,
    [summary, focusedProductId],
  );

  const legendItems = useMemo(
    () => [
      { label: 'Liquid level = projected stock at timeline', color: '#d4942a' },
      { label: 'Brass tick = par line', color: '#d9a441' },
      { label: 'Dashed line = actual pours remaining', color: '#a8a29e' },
      { label: 'Amber tag = dry before close', color: '#d97706' },
    ],
    [],
  );

  return (
    <AppShell immersive>
      <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
        {(s) => s && activePlan && (
          <StagePage
            label="Back bar shelf"
            view={view}
            title={activePlan.planName}
            meta={`${activePlan.headcount} guests · ${s.totalCases} cases · $${s.totalOrderCost.toFixed(0)}`}
            breadcrumb={[
              ...plans.map((p) => ({
                label: p.planName.split('—')[0]?.trim() ?? p.planName,
                onClick: () => {
                  setSelectedPlanId(p.id);
                  setFocusedProductId(null);
                  setScrubHour(p.planName.startsWith('Tonight') ? 2 : 0);
                },
              })),
            ]}
            topRight={<ViewToggle value={view} onChange={setView} stageLabel="Shelf" glass={view === 'stage'} />}
            lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
            legend={<Legend title="Shelf key" items={legendItems} collapsible defaultOpen={false} />}
            bottomRight={<ViewAsSwitch options={VIEW_ROLES} value={viewRole} onChange={setViewRole} />}
            side={
              <TodayPanel
                bare
                items={todayItems}
                activeId={focusedProductId ? `dry-${focusedProductId}` : undefined}
                onSelect={(item) => {
                  item.onClick?.();
                }}
              />
            }
            sideCount={todayItems.length}
            stage={
              <div className="relative h-full w-full md:w-[calc(100%-var(--side-w,0px))]">
                <BackBarShelf
                  summary={s}
                  lens={lens}
                  viewRole={viewRole}
                  scrubHour={scrubHour}
                  onScrubHour={setScrubHour}
                  focusedProductId={focusedProductId}
                  onFocusProduct={setFocusedProductId}
                />

                {focusedProduct && (
                  <div
                    className="pointer-events-auto absolute bottom-20 left-4 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface/95 px-4 py-2.5 shadow-lg backdrop-blur-md"
                    data-testid="focused-bottle-card"
                  >
                    <div>
                      <div className="text-sm font-semibold text-fg">{focusedProduct.product.name}</div>
                      <div className="font-mono text-xs text-muted">
                        Par {focusedProduct.parUnits} · On hand {focusedProduct.product.onHand} · Order{' '}
                        {focusedProduct.casesToOrder} cases (${focusedProduct.orderCost.toFixed(2)})
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => navigate('/speed-rail')}>
                      Log pour
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setFocusedProductId(null)}>
                      Close
                    </Button>
                  </div>
                )}
              </div>
            }
            list={
              <div className="mx-auto max-w-6xl space-y-4 p-4 pt-16 md:p-6 md:pt-16">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm text-muted">
                    Showing <strong className="text-fg">{s.products.length}</strong> products ·{' '}
                    <span className="font-mono text-fg" data-testid="list-total-cases">
                      {s.totalCases} cases
                    </span>{' '}
                    ·{' '}
                    <span className="font-mono text-fg" data-testid="list-total-cost">
                      ${s.totalOrderCost.toFixed(2)}
                    </span>
                  </div>
                  <Button size="sm" onClick={() => navigate('/par-sheet')}>
                    Open Par Sheet
                  </Button>
                </div>

                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Product</Th>
                        <Th>Kind</Th>
                        <Th numeric>Par</Th>
                        <Th numeric>On hand</Th>
                        <Th numeric>Cases</Th>
                        <Th numeric>Order cost</Th>
                        <Th>Burn status</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {s.products.map((item) => (
                        <Tr key={item.product.id}>
                          <Td className="font-medium text-fg">{item.product.name}</Td>
                          <Td className="capitalize text-muted">{item.product.kind}</Td>
                          <Td numeric>{item.parUnits}</Td>
                          <Td numeric>{item.product.onHand}</Td>
                          <Td numeric>{item.casesToOrder}</Td>
                          <Td numeric>${item.orderCost.toFixed(2)}</Td>
                          <Td>
                            {item.burnStatus === 'dry' ? (
                              <Badge tone="bad">Dry now</Badge>
                            ) : item.burnStatus === 'dry-before-close' ? (
                              <Badge tone="warn">
                                Dry ~{item.projectedDryAtMs ? formatClock(item.projectedDryAtMs) : 'soon'}
                              </Badge>
                            ) : (
                              <Badge tone="ok">On track</Badge>
                            )}
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            }
          />
        )}
      </DataState>
    </AppShell>
  );
}
