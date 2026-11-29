import { supabase } from './supabase';

export type ListKind = 'grocery' | 'todo';

const TABLE: Record<ListKind, string> = { grocery: 'grocery_lists', todo: 'todo_lists' };

export type ListSummary = { id: string; name: string; sort_order: number };

function check({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message);
}

export async function fetchLists(kind: ListKind, householdId: string): Promise<{ lists: ListSummary[] }> {
  const { data, error } = await supabase
    .from(TABLE[kind])
    .select('id, name, sort_order')
    .eq('household_id', householdId)
    .order('sort_order')
    .order('created_at');
  if (error) throw new Error(error.message);
  return { lists: (data ?? []) as ListSummary[] };
}

export const fetchGroceryLists = (householdId: string) => fetchLists('grocery', householdId);
export const fetchTodoLists = (householdId: string) => fetchLists('todo', householdId);

export async function createList(kind: ListKind, householdId: string, name: string, sortOrder: number) {
  check(await supabase.from(TABLE[kind]).insert({ household_id: householdId, name: name.trim(), sort_order: sortOrder }));
}

export async function renameList(kind: ListKind, id: string, name: string) {
  check(await supabase.from(TABLE[kind]).update({ name: name.trim() }).eq('id', id));
}

/** Deletes the list and everything on it. */
export async function deleteList(kind: ListKind, id: string) {
  check(await supabase.from(TABLE[kind]).delete().eq('id', id));
}
