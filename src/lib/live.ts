import { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { useHousehold } from './household';
import { supabase } from './supabase';

/** Dev-only: the /dev screen gallery supplies sample data here, keyed by the comma-joined table list. */
export const LiveQueryOverride = createContext<Record<string, unknown> | null>(null);

/**
 * Loads data for the current household and reloads it whenever one of `tables` changes
 * (on any device). `fetcher` must be stable, e.g. a module-level function.
 */
export function useLiveQuery<T>(tables: string[], fetcher: (householdId: string) => Promise<T>, initial: T) {
  const { current } = useHousehold();
  const householdId = current?.id ?? null;
  const [result, setResult] = useState<{ householdId: string | null; data: T }>({ householdId: null, data: initial });
  const [version, setVersion] = useState(0);
  const tablesKey = tables.join(',');

  const override = useContext(LiveQueryOverride);
  const overridden = override !== null;

  useEffect(() => {
    if (!householdId || overridden) return;
    let active = true;
    fetcher(householdId)
      .then((data) => {
        if (active) setResult({ householdId, data });
      })
      .catch((e: Error) => console.warn(`Failed to load ${tablesKey}`, e.message));
    return () => {
      active = false;
    };
  }, [householdId, fetcher, version, tablesKey, overridden]);

  useEffect(() => {
    if (!householdId || overridden) return;
    const channel = supabase.channel(`live:${tablesKey}:${householdId}:${Math.random().toString(36).slice(2)}`);
    for (const table of tablesKey.split(',')) {
      // Row-level security limits inserts/updates to this user's households; deletes just trigger a reload.
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => setVersion((v) => v + 1));
    }
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, tablesKey, overridden]);

  /** Optimistic local edit; the next reload replaces it with server data. */
  const update = useCallback((fn: (data: T) => T) => setResult((r) => ({ ...r, data: fn(r.data) })), []);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  if (override) return { data: (tablesKey in override ? override[tablesKey] : initial) as T, loading: false, update, reload };

  const fresh = result.householdId === householdId;
  return { data: fresh ? result.data : initial, loading: !fresh, update, reload };
}
