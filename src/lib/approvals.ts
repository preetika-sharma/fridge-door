import { supabase } from './supabase';

export type PendingRequest = { kind: 'grocery' | 'task'; id: string; title: string; listName: string; createdBy: string; createdAt: string };

export async function fetchPending(householdId: string): Promise<PendingRequest[]> {
  const [items, tasks] = await Promise.all([
    supabase
      .from('grocery_items')
      .select('id, name, created_by, created_at, list:grocery_lists(name)')
      .eq('household_id', householdId)
      .eq('status', 'pending'),
    supabase
      .from('tasks')
      .select('id, title, created_by, created_at, list:todo_lists(name)')
      .eq('household_id', householdId)
      .eq('status', 'pending'),
  ]);
  if (items.error) throw new Error(items.error.message);
  if (tasks.error) throw new Error(tasks.error.message);
  const requests: PendingRequest[] = [
    ...(items.data as any[]).map((r) => ({ kind: 'grocery' as const, id: r.id, title: r.name, listName: r.list?.name ?? '', createdBy: r.created_by, createdAt: r.created_at })),
    ...(tasks.data as any[]).map((r) => ({ kind: 'task' as const, id: r.id, title: r.title, listName: r.list?.name ?? '', createdBy: r.created_by, createdAt: r.created_at })),
  ];
  return requests.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
}

const TABLE = { grocery: 'grocery_items', task: 'tasks' } as const;

export async function approve(request: PendingRequest) {
  const { error } = await supabase.from(TABLE[request.kind]).update({ status: 'open' }).eq('id', request.id);
  if (error) throw new Error(error.message);
}

export async function reject(request: PendingRequest) {
  const { error } = await supabase.from(TABLE[request.kind]).delete().eq('id', request.id);
  if (error) throw new Error(error.message);
}
