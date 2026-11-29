import { nameKey } from './categories';
import { supabase } from './supabase';

export type ItemStatus = 'pending' | 'open' | 'done';

export type GroceryList = { id: string; name: string; sort_order: number };

export type GroceryItem = {
  id: string;
  list_id: string;
  name: string;
  quantity: string;
  note: string;
  category: string;
  status: ItemStatus;
  created_by: string;
  created_at: string;
  done_at: string | null;
};

export type CatalogEntry = { name_key: string; name: string; category: string; times_added: number };

export type GroceryData = { lists: GroceryList[]; items: GroceryItem[]; catalog: CatalogEntry[] };

export const EMPTY_GROCERY: GroceryData = { lists: [], items: [], catalog: [] };

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as T;
}

export async function fetchGrocery(householdId: string): Promise<GroceryData> {
  const [lists, items, catalog] = await Promise.all([
    supabase.from('grocery_lists').select('id, name, sort_order').eq('household_id', householdId).order('sort_order').order('created_at'),
    supabase
      .from('grocery_items')
      .select('id, list_id, name, quantity, note, category, status, created_by, created_at, done_at')
      .eq('household_id', householdId)
      .order('created_at'),
    supabase
      .from('grocery_catalog')
      .select('name_key, name, category, times_added')
      .eq('household_id', householdId)
      .order('times_added', { ascending: false })
      .limit(500),
  ]);
  return { lists: check(lists), items: check(items), catalog: check(catalog) };
}

export async function addGroceryItem(input: { listId: string; name: string; category: string; pending: boolean }) {
  check(
    await supabase.from('grocery_items').insert({
      list_id: input.listId,
      name: input.name.trim(),
      category: input.category,
      status: input.pending ? 'pending' : 'open',
    }),
  );
}

/** Adults only (RLS). Remembers the item and its aisle for autocomplete and next time. */
export async function rememberItem(householdId: string, name: string, category: string) {
  const key = nameKey(name);
  const { data } = await supabase
    .from('grocery_catalog')
    .select('times_added')
    .eq('household_id', householdId)
    .eq('name_key', key)
    .maybeSingle();
  await supabase.from('grocery_catalog').upsert({
    household_id: householdId,
    name_key: key,
    name: name.trim(),
    category,
    times_added: (data?.times_added ?? 0) + 1,
    updated_at: new Date().toISOString(),
  });
}

export async function updateGroceryItem(id: string, fields: Partial<Pick<GroceryItem, 'name' | 'quantity' | 'note' | 'category' | 'status' | 'list_id'>>) {
  const patch: Record<string, unknown> = { ...fields };
  if (fields.status === 'done') patch.done_at = new Date().toISOString();
  if (fields.status === 'open') patch.done_at = null;
  check(await supabase.from('grocery_items').update(patch).eq('id', id));
}

export async function deleteGroceryItem(id: string) {
  check(await supabase.from('grocery_items').delete().eq('id', id));
}

export async function clearDoneItems(listId: string) {
  check(await supabase.from('grocery_items').delete().eq('list_id', listId).eq('status', 'done'));
}
