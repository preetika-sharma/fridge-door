import { supabase } from './supabase';
import type { ItemStatus } from './grocery';

export type Recurrence = 'daily' | 'weekly' | 'monthly';

export type TodoList = { id: string; name: string; sort_order: number };

export type Task = {
  id: string;
  list_id: string;
  title: string;
  notes: string;
  assignee_id: string | null;
  due_on: string | null;
  recurrence: Recurrence | null;
  status: ItemStatus;
  created_by: string;
  created_at: string;
  done_at: string | null;
};

export type TodoData = { lists: TodoList[]; tasks: Task[] };

export const EMPTY_TODOS: TodoData = { lists: [], tasks: [] };

export const RECURRENCE_LABEL: Record<Recurrence, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

const TASK_COLUMNS = 'id, list_id, title, notes, assignee_id, due_on, recurrence, status, created_by, created_at, done_at';

function check<T>({ data, error }: { data: T | null; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data as T;
}

export async function fetchTodos(householdId: string): Promise<TodoData> {
  const [lists, active, done] = await Promise.all([
    supabase.from('todo_lists').select('id, name, sort_order').eq('household_id', householdId).order('sort_order').order('created_at'),
    supabase.from('tasks').select(TASK_COLUMNS).eq('household_id', householdId).neq('status', 'done').order('created_at'),
    // Completed tasks pile up over time; only the recent ones are shown.
    supabase.from('tasks').select(TASK_COLUMNS).eq('household_id', householdId).eq('status', 'done').order('done_at', { ascending: false }).limit(50),
  ]);
  return { lists: check(lists), tasks: [...check<Task[]>(active), ...check<Task[]>(done)] };
}

export async function addTask(input: { listId: string; title: string; assigneeId: string | null; pending: boolean }) {
  check(
    await supabase.from('tasks').insert({
      list_id: input.listId,
      title: input.title.trim(),
      assignee_id: input.assigneeId,
      status: input.pending ? 'pending' : 'open',
    }),
  );
}

export async function updateTask(
  id: string,
  fields: Partial<Pick<Task, 'title' | 'notes' | 'assignee_id' | 'due_on' | 'recurrence' | 'list_id' | 'status'>>,
) {
  check(await supabase.from('tasks').update(fields).eq('id', id));
}

export async function setTaskDone(id: string, done: boolean) {
  check(await supabase.rpc('set_task_done', { p_task: id, p_done: done }));
}

export async function deleteTask(id: string) {
  check(await supabase.from('tasks').delete().eq('id', id));
}

/** Sort: overdue and soonest first, undated last, then oldest first. */
export function compareTasks(a: Task, b: Task) {
  if (a.due_on !== b.due_on) {
    if (!a.due_on) return 1;
    if (!b.due_on) return -1;
    return a.due_on < b.due_on ? -1 : 1;
  }
  return a.created_at < b.created_at ? -1 : 1;
}
