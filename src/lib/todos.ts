import { supabase } from './supabase';
import type { ItemStatus } from './grocery';

export type Recurrence = 'daily' | 'weekly' | 'monthly';

export type Priority = 'urgent' | 'high' | 'medium' | 'low';

export const PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low'];

export const PRIORITY_LABEL: Record<Priority, string> = { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' };

export type TodoList = { id: string; name: string; sort_order: number };

export type Task = {
  id: string;
  list_id: string;
  title: string;
  notes: string;
  assignee_id: string | null;
  due_on: string | null;
  recurrence: Recurrence | null;
  priority: Priority | null;
  /** False while the assignee hasn't opened a task someone else gave them (drives the To-dos badge). */
  assignee_seen: boolean;
  status: ItemStatus;
  created_by: string;
  created_at: string;
  done_at: string | null;
};

export type TodoData = { lists: TodoList[]; tasks: Task[] };

export const EMPTY_TODOS: TodoData = { lists: [], tasks: [] };

export const RECURRENCE_LABEL: Record<Recurrence, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

const TASK_COLUMNS = 'id, list_id, title, notes, assignee_id, due_on, recurrence, priority, assignee_seen, status, created_by, created_at, done_at';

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
  fields: Partial<Pick<Task, 'title' | 'notes' | 'assignee_id' | 'due_on' | 'recurrence' | 'priority' | 'list_id' | 'status'>>,
) {
  check(await supabase.from('tasks').update(fields).eq('id', id));
}

export async function setTaskDone(id: string, done: boolean) {
  check(await supabase.rpc('set_task_done', { p_task: id, p_done: done }));
}

/** The assignee opened the task, so it no longer counts as new for them. */
export async function markTaskSeen(id: string) {
  check(await supabase.rpc('mark_task_seen', { p_task: id }));
}

/** Open tasks assigned to this user that they haven't opened yet. */
export function isNewFor(task: Task, userId: string | undefined) {
  return task.status === 'open' && !task.assignee_seen && !!userId && task.assignee_id === userId;
}

export async function deleteTask(id: string) {
  check(await supabase.from('tasks').delete().eq('id', id));
}

const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
const priorityRank = (p: Priority | null) => (p ? PRIORITY_RANK[p] : 4);

/** Sort: due date first (overdue and soonest first, undated last), then priority, then oldest first. */
export function compareTasks(a: Task, b: Task) {
  if (a.due_on !== b.due_on) {
    if (!a.due_on) return 1;
    if (!b.due_on) return -1;
    return a.due_on < b.due_on ? -1 : 1;
  }
  if (a.priority !== b.priority) return priorityRank(a.priority) - priorityRank(b.priority);
  return a.created_at < b.created_at ? -1 : 1;
}
