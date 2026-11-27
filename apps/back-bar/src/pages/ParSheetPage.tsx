import { useState } from 'react';
import { Download, Plus } from 'lucide-react';

import { AppShell } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Dialog,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { PRODUCT_KINDS, type ProductKind } from '../model';
import { canEditPlan, createProduct, exportParSheetCsv, updateProduct } from '../domain/store';
import { useBackBar } from '../domain/useBackBar';

export function ParSheetPage() {
  const { loading, error, reload, store, user, plans, activePlan, setSelectedPlanId, summary } = useBackBar();
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add product form state
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ProductKind>('wine');
  const [share, setShare] = useState('20');
  const [unitMl, setUnitMl] = useState('750');
  const [serveMl, setServeMl] = useState('150');
  const [packSize, setPackSize] = useState('6');
  const [unitCost, setUnitCost] = useState('18.00');
  const [onHand, setOnHand] = useState('0');
  const [returnable, setReturnable] = useState(false);

  const editable = activePlan ? canEditPlan(user, activePlan) : false;

  async function handleOnHandChange(productId: string, raw: string) {
    if (!summary) return;
    const item = summary.products.find((p) => p.product.id === productId);
    if (!item) return;
    const nextVal = Math.max(0, Math.round(Number(raw) || 0));
    setActionErr(null);
    try {
      await updateProduct(store, user, item.product, { onHand: nextVal });
      await reload();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : 'Failed to update stock');
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!activePlan) return;
    setActionErr(null);
    try {
      await createProduct(store, user, activePlan, {
        planId: activePlan.id,
        name,
        kind,
        share: Number(share) || 20,
        unitMl: Number(unitMl) || 750,
        serveMl: Number(serveMl) || 150,
        packSize: Number(packSize) || 6,
        unitCost: Number(unitCost) || 15,
        onHand: Number(onHand) || 0,
        returnable,
      });
      setAddOpen(false);
      setName('');
      await reload();
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Could not add product');
    }
  }

  function handleExportCsv() {
    if (!summary || !activePlan) return;
    const csv = exportParSheetCsv(
      activePlan.planName,
      summary.products.map((p) => ({
        name: p.product.name,
        kind: p.product.kind,
        parUnits: p.parUnits,
        onHand: p.product.onHand,
        packSize: p.product.packSize,
        casesToOrder: p.casesToOrder,
        orderUnits: p.orderUnits,
        unitCost: p.product.unitCost,
        orderCost: p.orderCost,
        returnable: p.product.returnable,
      })),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePlan.planName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-par-sheet.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
        <PageHeader
          title="Par Sheet"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {plans.length > 1 && activePlan && (
                <Select
                  aria-label="Select bar plan"
                  value={activePlan.id}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.planName}
                    </option>
                  ))}
                </Select>
              )}
              <Button variant="secondary" onClick={handleExportCsv} disabled={!summary}>
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
              <Button onClick={() => setAddOpen(true)} disabled={!editable}>
                <Plus className="h-4 w-4" />
                Add product
              </Button>
            </div>
          }
        />

        {actionErr && <InlineError error={actionErr} />}

        <DataState state={{ loading: loading && !summary, error, data: summary, reload }}>
          {(s) => s && activePlan && (
            <>
              <StatStrip>
                <Stat label="Guests" value={String(activePlan.headcount)} hint={`${s.throughput.drinkers.toFixed(0)} drinkers`} />
                <Stat label="Cases to order" value={<span data-testid="par-total-cases">{s.totalCases}</span>} />
                <Stat label="Order value" value={<span data-testid="par-total-cost">${s.totalOrderCost.toFixed(2)}</span>} />
                <Stat label="Ice required" value={`${s.throughput.iceKg} kg`} hint={`${s.throughput.iceBags} bags`} />
              </StatStrip>

              <Section title="Supplier order in whole cases">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Product</Th>
                        <Th>Kind</Th>
                        <Th numeric>Serves</Th>
                        <Th numeric>Par</Th>
                        <Th numeric>On hand</Th>
                        <Th numeric>Pack</Th>
                        <Th numeric>Cases</Th>
                        <Th numeric>Order cost</Th>
                        <Th>Terms</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {s.products.map((item) => (
                        <Tr key={item.product.id}>
                          <Td className="font-medium text-fg">{item.product.name}</Td>
                          <Td className="capitalize text-muted">{item.product.kind}</Td>
                          <Td numeric>{Math.round(item.totalServes)}</Td>
                          <Td numeric>{item.parUnits}</Td>
                          <Td numeric>
                            {editable ? (
                              <input
                                type="number"
                                min={0}
                                aria-label={`On hand for ${item.product.name}`}
                                defaultValue={item.product.onHand}
                                onBlur={(e) => handleOnHandChange(item.product.id, e.target.value)}
                                className="w-16 rounded border border-border bg-bg px-2 py-1 text-right font-mono text-xs text-fg"
                              />
                            ) : (
                              <span>{item.product.onHand}</span>
                            )}
                          </Td>
                          <Td numeric>{item.product.packSize}</Td>
                          <Td numeric className="font-semibold text-fg">
                            {item.casesToOrder}
                          </Td>
                          <Td numeric>${item.orderCost.toFixed(2)}</Td>
                          <Td>
                            <Badge tone={item.product.returnable ? 'ok' : 'neutral'}>
                              {item.product.returnable ? 'Sale/return' : `${Math.round(item.bufferRate * 100)}% buf`}
                            </Badge>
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

        <Dialog open={addOpen} onClose={() => setAddOpen(false)} title="Add beverage product">
          <form onSubmit={handleCreateProduct} className="space-y-3">
            <Field label="Product name" htmlFor="prod-name">
              <Input id="prod-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tasmanian Chardonnay" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kind" htmlFor="prod-kind">
                <Select id="prod-kind" value={kind} onChange={(e) => setKind(e.target.value as ProductKind)}>
                  {PRODUCT_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Kind share (%)" htmlFor="prod-share">
                <Input id="prod-share" type="number" min={1} max={100} value={share} onChange={(e) => setShare(e.target.value)} />
              </Field>
              <Field label="Unit (ml)" htmlFor="prod-unit">
                <Input id="prod-unit" type="number" min={100} value={unitMl} onChange={(e) => setUnitMl(e.target.value)} />
              </Field>
              <Field label="Serve (ml)" htmlFor="prod-serve">
                <Input id="prod-serve" type="number" min={15} value={serveMl} onChange={(e) => setServeMl(e.target.value)} />
              </Field>
              <Field label="Pack size" htmlFor="prod-pack">
                <Input id="prod-pack" type="number" min={1} value={packSize} onChange={(e) => setPackSize(e.target.value)} />
              </Field>
              <Field label="Unit cost ($)" htmlFor="prod-cost">
                <Input id="prod-cost" type="number" step="0.1" min={0} value={unitCost} onChange={(e) => setUnitCost(e.target.value)} />
              </Field>
              <Field label="On hand" htmlFor="prod-onhand">
                <Input id="prod-onhand" type="number" min={0} value={onHand} onChange={(e) => setOnHand(e.target.value)} />
              </Field>
              <Field label="Sale-or-return" htmlFor="prod-ret">
                <label className="flex h-9 items-center gap-2 text-sm text-fg">
                  <input id="prod-ret" type="checkbox" checked={returnable} onChange={(e) => setReturnable(e.target.checked)} />
                  Returnable
                </label>
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add product</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
