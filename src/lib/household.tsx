import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from './auth';
import { supabase } from './supabase';
import type { Member, MyHousehold, Role } from './types';

const CURRENT_KEY = 'fridge-door:current-household';

type HouseholdState = {
  households: MyHousehold[];
  current: MyHousehold | null;
  members: Member[];
  loading: boolean;
  role: Role | null;
  isAdult: boolean;
  isAdmin: boolean;
  select: (householdId: string) => Promise<void>;
  refresh: () => Promise<void>;
};

async function fetchHouseholds(userId: string | undefined): Promise<MyHousehold[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('memberships')
    .select('role, household:households(id, name, emoji, color)')
    .eq('user_id', userId)
    .order('joined_at');
  if (error) console.warn('Failed to load households', error.message);
  return ((data ?? []) as any[]).filter((row) => row.household).map((row) => ({ ...row.household, role: row.role }) as MyHousehold);
}

async function fetchMembers(householdId: string | null): Promise<Member[]> {
  if (!householdId) return [];
  const { data, error } = await supabase
    .from('memberships')
    .select('role, joined_at, profile:profiles(id, display_name, avatar_url, color)')
    .eq('household_id', householdId)
    .order('joined_at');
  if (error) console.warn('Failed to load members', error.message);
  return ((data ?? []) as any[]).filter((m) => m.profile) as Member[];
}

export const HouseholdContext = createContext<HouseholdState | null>(null);

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [households, setHouseholds] = useState<MyHousehold[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  // The user id households were last loaded for; loading until it matches the current user.
  const [loadedFor, setLoadedFor] = useState<string | null | undefined>(undefined);
  const loading = loadedFor !== (userId ?? null);

  const applyHouseholds = useCallback(
    (list: MyHousehold[], saved: string | null) => {
      setHouseholds(list);
      setCurrentId((prev) => {
        const wanted = prev ?? saved;
        return list.some((h) => h.id === wanted) ? wanted : (list[0]?.id ?? null);
      });
      setLoadedFor(userId ?? null);
    },
    [userId],
  );

  const loadHouseholds = useCallback(async () => {
    const [list, saved] = await Promise.all([fetchHouseholds(userId), AsyncStorage.getItem(CURRENT_KEY)]);
    applyHouseholds(list, saved);
  }, [userId, applyHouseholds]);

  const loadMembers = useCallback(async () => {
    setMembers(await fetchMembers(currentId));
  }, [currentId]);

  // Initial loads ignore responses that arrive after the user or household changed.
  useEffect(() => {
    let active = true;
    Promise.all([fetchHouseholds(userId), AsyncStorage.getItem(CURRENT_KEY)]).then(([list, saved]) => {
      if (active) applyHouseholds(list, saved);
    });
    return () => {
      active = false;
    };
  }, [userId, applyHouseholds]);

  useEffect(() => {
    let active = true;
    fetchMembers(currentId).then((list) => {
      if (active) setMembers(list);
    });
    return () => {
      active = false;
    };
  }, [currentId]);

  // Keep membership changes (joins, role changes, removals) live.
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`memberships:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memberships' }, () => {
        loadHouseholds();
        loadMembers();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'households' }, () => loadHouseholds())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, loadHouseholds, loadMembers]);

  const select = useCallback(async (householdId: string) => {
    setCurrentId(householdId);
    await AsyncStorage.setItem(CURRENT_KEY, householdId);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadHouseholds(), loadMembers()]);
  }, [loadHouseholds, loadMembers]);

  const value = useMemo<HouseholdState>(() => {
    const current = households.find((h) => h.id === currentId) ?? null;
    const role = current?.role ?? null;
    return {
      households,
      current,
      members,
      loading,
      role,
      isAdult: role === 'admin' || role === 'adult',
      isAdmin: role === 'admin',
      select,
      refresh,
    };
  }, [households, currentId, members, loading, select, refresh]);

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error('useHousehold must be used inside HouseholdProvider');
  return ctx;
}
