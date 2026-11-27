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

import { formatClock } from '../domain/rules';
import { useBackBar } from '../domain/useBackBar';

export function LastCallPage() {
  const { loading, error, reload, summary } = useBackBar(5000);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader title="Last Call" />

        <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
          {(s) => s && (
            <>
              <StatStrip>
                <Stat label="Dry now" value={String(s.dryNow.length)} />
                <Stat label="Dry before close" value={String(s.dryBeforeClose.length)} />
                <Stat label="Close time" value={formatClock(new Date(s.plan.endsAt).getTime())} />
              </StatStrip>

              <Section title="Stock-out forecast per bottle (30-min rolling rate)">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Product</Th>
                        <Th numeric>Poured (30m)</Th>
                        <Th numeric>Rate / hr</Th>
                        <Th numeric>Remaining serves</Th>
                        <Th>Projected dry</Th>
                        <Th>Status</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {s.products.map((item) => (
                        <Tr key={item.product.id}>
                          <Td className="font-medium text-fg">{item.product.name}</Td>
                          <Td numeric>{item.recentPoursInWindow}</Td>
                          <Td numeric>{(item.ratePerMin * 60).toFixed(1)}</Td>
                          <Td numeric>{Math.round(item.remainingServesActual)}</Td>
                          <Td className="font-mono text-xs">
                            {item.projectedDryAtMs ? formatClock(item.projectedDryAtMs) : 'After close'}
                          </Td>
                          <Td>
                            {item.burnStatus === 'dry' ? (
                              <Badge tone="bad">Dry</Badge>
                            ) : item.burnStatus === 'dry-before-close' ? (
                              <Badge tone="warn">Dry before close</Badge>
                            ) : (
                              <Badge tone="ok">Covers close</Badge>
                            )}
                          </Td>
                        </Tr>
                      ))}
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
