import { nameKey } from './categories';
import { addDays, fromISODate, today } from './dates';
import { supabase } from './supabase';

export type FridgeStatus = 'active' | 'used' | 'tossed';

export type FridgeItem = {
  id: string;
  name: string;
  quantity: string;
  category: string;
  expires_on: string | null;
  status: FridgeStatus;
  added_by: string;
  added_at: string;
  finished_by: string | null;
  finished_at: string | null;
};

/** Active items, plus items finished in the last week (for the Kid activity list). */
export type FridgeData = { items: FridgeItem[]; recent: FridgeItem[] };

export const EMPTY_FRIDGE: FridgeData = { items: [], recent: [] };

const COLUMNS = 'id, name, quantity, category, expires_on, status, added_by, added_at, finished_by, finished_at';

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as T;
}

export async function fetchFridge(householdId: string): Promise<FridgeData> {
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [items, recent] = await Promise.all([
    supabase.from('fridge_items').select(COLUMNS).eq('household_id', householdId).eq('status', 'active').order('expires_on', { nullsFirst: false }),
    supabase
      .from('fridge_items')
      .select(COLUMNS)
      .eq('household_id', householdId)
      .neq('status', 'active')
      .gte('finished_at', weekAgo)
      .order('finished_at', { ascending: false }),
  ]);
  return { items: check(items), recent: check(recent) };
}

export type NewFridgeItem = { name: string; quantity?: string; category: string; expiresOn: string | null };

export async function addFridgeItems(householdId: string, items: NewFridgeItem[]) {
  if (items.length === 0) return;
  check(
    await supabase.from('fridge_items').insert(
      items.map((i) => ({
        household_id: householdId,
        name: i.name.trim(),
        quantity: (i.quantity ?? '').trim(),
        category: i.category,
        expires_on: i.expiresOn,
      })),
    ),
  );
}

export async function updateFridgeItem(id: string, fields: Partial<Pick<FridgeItem, 'name' | 'quantity' | 'category' | 'expires_on'>>) {
  check(await supabase.from('fridge_items').update(fields).eq('id', id));
}

/** Used up or tossed. Anyone in the household can do this, kids included. */
export async function finishFridgeItem(id: string, status: 'used' | 'tossed') {
  check(await supabase.rpc('finish_fridge_item', { p_item: id, p_status: status }));
}

/** Adults only: put a finished item back in the fridge. */
export async function undoFinish(id: string) {
  check(await supabase.from('fridge_items').update({ status: 'active', finished_by: null, finished_at: null }).eq('id', id));
}

export async function deleteFridgeItem(id: string) {
  check(await supabase.from('fridge_items').delete().eq('id', id));
}

// ─── Expiry suggestions ──────────────────────────────────────────────────

/** Typical fridge life in days, by aisle. Null = don't guess. */
const CATEGORY_DAYS: Record<string, number | null> = {
  Produce: 5,
  Bakery: 5,
  'Meat & Seafood': 2,
  'Dairy & Eggs': 7,
  Frozen: 90,
  Pantry: null,
  Snacks: null,
  Beverages: 7,
};

/** More specific guesses for common items, matched at the start of a word. */
const ITEM_DAYS: [string, number][] = [
  ['berr', 4], ['strawberr', 4], ['blueberr', 7], ['raspberr', 3], ['banana', 5], ['avocado', 4], ['apple', 21],
  ['orange', 14], ['lemon', 21], ['lime', 21], ['grape', 7], ['carrot', 21], ['potato', 30], ['onion', 30],
  ['spinach', 5], ['lettuce', 5], ['salad', 4], ['herb', 5], ['cilantro', 5], ['mushroom', 5], ['tomato', 5],
  ['milk', 7], ['egg', 21], ['yogurt', 10], ['yoghurt', 10], ['cheese', 21], ['paneer', 5], ['butter', 30],
  ['cream', 7], ['tofu', 5], ['juice', 7], ['chicken', 2], ['fish', 2], ['salmon', 2], ['shrimp', 2],
  ['ground', 2], ['mince', 2], ['bacon', 7], ['ham', 5], ['sausage', 5], ['leftover', 3],
];

export function suggestExpiry(name: string, category: string): string | null {
  const key = ` ${nameKey(name)}`;
  let best: [string, number] | null = null;
  for (const entry of ITEM_DAYS) {
    if (key.includes(` ${entry[0]}`) && (!best || entry[0].length > best[0].length)) best = entry;
  }
  const days = best ? best[1] : CATEGORY_DAYS[category];
  return days == null ? null : addDays(today(), days);
}

/** Categories that usually belong in the fridge or freezer (pre-ticked when moving shopping into the fridge). */
export const PERISHABLE = new Set(['Produce', 'Bakery', 'Meat & Seafood', 'Dairy & Eggs', 'Frozen']);

// ─── Freshness ───────────────────────────────────────────────────────────

export type Freshness = 'expired' | 'soon' | 'fresh' | 'none';

function daysUntil(iso: string) {
  return Math.round((fromISODate(iso).getTime() - fromISODate(today()).getTime()) / 86_400_000);
}

/** Expired, expiring within 2 days, fresh, or no date. */
export function freshness(iso: string | null): Freshness {
  if (!iso) return 'none';
  const d = daysUntil(iso);
  if (d < 0) return 'expired';
  if (d <= 2) return 'soon';
  return 'fresh';
}

export function expiryLabel(iso: string | null) {
  if (!iso) return 'No expiry date';
  const d = daysUntil(iso);
  if (d < -1) return `Expired ${-d} days ago`;
  if (d === -1) return 'Expired yesterday';
  if (d === 0) return 'Expires today';
  if (d === 1) return 'Expires tomorrow';
  if (d < 14) return `Expires in ${d} days`;
  return `Expires ${fromISODate(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}
