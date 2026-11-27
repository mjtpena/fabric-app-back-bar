import { AppShell } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { useBackBar } from '../domain/useBackBar';

export function BarBackPage() {
  const { loading, error, reload, summary } = useBackBar();

  const returnableCredit = summary
    ? summary.products
        .filter((p) => p.product.returnable)
        .reduce((s, p) => s + Math.floor(p.remainingUnitsActual) * p.product.unitCost, 0)
    : 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader title="Bar Back" />

        <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
          {(s) => s && (
            <>
              <StatStrip>
                <Stat label="Elapsed" value={`${s.elapsedHours.toFixed(1)} h`} hint={`of ${s.throughput.totalHours.toFixed(1)} h`} />
                <Stat label="Returnable credit" value={`$${returnableCredit.toFixed(2)}`} hint="Unopened returnable stock" />
                <Stat label="Products tracked" value={String(s.products.length)} />
              </StatStrip>

              <Section title="End-of-night count vs forecast variance">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Product</Th>
                        <Th numeric>Opening stock</Th>
                        <Th numeric>Expected left</Th>
                        <Th numeric>Actual left</Th>
                        <Th numeric>Variance</Th>
                        <Th>Status</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {s.products.map((item) => {
                        const expectedUnits = item.projectedRemainingUnitsAt(s.elapsedHours);
                        const actualUnits = item.remainingUnitsActual;
                        const variance = actualUnits - expectedUnits;
                        return (
                          <Tr key={item.product.id}>
                            <Td className="font-medium text-fg">{item.product.name}</Td>
                            <Td numeric>{item.product.onHand}</Td>
                            <Td numeric>{expectedUnits.toFixed(1)}</Td>
                            <Td numeric>{actualUnits.toFixed(1)}</Td>
                            <Td numeric className="font-mono">
                              {variance >= 0 ? `+${variance.toFixed(1)}` : variance.toFixed(1)}
                            </Td>
                            <Td>
                              {variance < -1.5 ? (
                                <Badge tone="warn">Pouring heavy</Badge>
                              ) : variance > 3 ? (
                                <Badge tone="neutral">Over-stocked</Badge>
                              ) : (
                                <Badge tone="ok">On curve</Badge>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
