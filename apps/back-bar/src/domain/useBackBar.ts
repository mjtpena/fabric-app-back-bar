/**
 * Shared reactive data hook for Back Bar screens.
 * Loads plans, products, and pours via DataStore, polls every 5s, and computes PlanSummary.
 */
import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';

import type { Schema } from '../model';
import { computePlanSummary, type PlanSummary } from './rules';
import { actorFromPerson, listBackBarData, type BackBarSnapshot } from './store';

export function useBackBar(pollMs = 5000) {
  const { store, me, config } = useApp<Schema>();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const fetcher = useCallback(() => listBackBarData(store), [store]);
  const state = useAsync<BackBarSnapshot>(fetcher, [fetcher]);

  usePolling(state.reload, pollMs);

  const persona = useMemo(() => config.personas.find((p) => p.sub === me.sub), [config.personas, me.sub]);
  const user = useMemo(() => actorFromPerson(me, persona?.role), [me, persona?.role]);

  const plans = state.data?.plans ?? [];
  const activePlan = useMemo(() => {
    if (plans.length === 0) return null;
    if (selectedPlanId) {
      const found = plans.find((p) => p.id === selectedPlanId);
      if (found) return found;
    }
    return plans[0] ?? null;
  }, [plans, selectedPlanId]);

  const nowMs = Date.now();

  const summary: PlanSummary | null = useMemo(() => {
    if (!activePlan || !state.data) return null;
    return computePlanSummary(activePlan, state.data.products, state.data.pours, nowMs);
  }, [activePlan, state.data, nowMs]);

  return {
    ...state,
    store,
    user,
    nowMs,
    plans,
    activePlan,
    selectedPlanId: activePlan?.id ?? null,
    setSelectedPlanId,
    summary,
  };
}
