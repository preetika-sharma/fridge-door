import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AddBar, PillRow, TitleRow } from '@/components/list-bits';
import { Avatar, Body, Checkbox, EmptyState, ErrorText, Group, Loading, Pill, Row, Screen, SectionLabel, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { notify } from '@/lib/confirm';
import { dueColor, formatDue } from '@/lib/dates';
import { useHousehold } from '@/lib/household';
import { useLiveQuery } from '@/lib/live';
import { listColor, priorityColor, space, useTheme } from '@/lib/theme';
import { addTask, compareTasks, EMPTY_TODOS, fetchTodos, isNewFor, markTaskSeen, PRIORITY_LABEL, RECURRENCE_LABEL, setTaskDone, type Task } from '@/lib/todos';

const TABLES = ['todo_lists', 'tasks'];
const MINE = 'mine';

export default function Todos() {
  const t = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const { members, isAdult } = useHousehold();
  const { data, loading, update, reload } = useLiveQuery(TABLES, fetchTodos, EMPTY_TODOS);
  const [filter, setFilter] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const myId = session?.user.id;

  const selected = filter ?? data.lists[0]?.id ?? MINE;
  const list = data.lists.find((l) => l.id === selected);
  const visible = useMemo(
    () => data.tasks.filter((task) => (selected === MINE ? task.assignee_id === myId : task.list_id === selected)),
    [data.tasks, selected, myId],
  );
  const open = visible.filter((task) => task.status !== 'done').sort(compareTasks);
  const done = visible.filter((task) => task.status === 'done');

  const memberById = useMemo(() => new Map(members.map((m) => [m.profile.id, m.profile])), [members]);

  async function add(title: string) {
    const target = list ?? data.lists[0];
    if (!target) return;
    setError(null);
    try {
      // From "My tasks", new tasks are assigned to me.
      await addTask({ listId: target.id, title: title.slice(0, 120), assigneeId: selected === MINE ? (myId ?? null) : null, pending: !isAdult });
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function toggle(task: Task) {
    const finishing = task.status !== 'done';
    update((d) => ({
      ...d,
      tasks: d.tasks.map((x) => (x.id === task.id ? { ...x, status: finishing ? 'done' : 'open', done_at: finishing ? new Date().toISOString() : null } : x)),
    }));
    try {
      await setTaskDone(task.id, finishing);
    } catch (e) {
      notify('Couldn’t update task', (e as Error).message);
    }
    reload();
  }

  // Opening a task clears its "new" dot and badge count; adults also get the editor.
  function openTask(task: Task) {
    if (isNewFor(task, myId)) {
      update((d) => ({ ...d, tasks: d.tasks.map((x) => (x.id === task.id ? { ...x, assignee_seen: true } : x)) }));
      markTaskSeen(task.id).catch(() => reload());
    }
    if (isAdult) router.push({ pathname: '/task/[id]', params: { id: task.id } });
  }

  if (loading) return <Loading />;

  const taskRow = (task: Task) => {
    const isNew = isNewFor(task, myId);
    const flag = task.status === 'done' ? null : priorityColor(t, task.priority);
    const assignee = task.assignee_id ? memberById.get(task.assignee_id) : undefined;
    const canCheck = task.status !== 'pending' && (isAdult || task.assignee_id === myId);
    const details = [
      task.due_on ? formatDue(task.due_on) : null,
      task.recurrence ? RECURRENCE_LABEL[task.recurrence] : null,
      selected === MINE ? data.lists.find((l) => l.id === task.list_id)?.name : null,
    ].filter(Boolean);
    return (
      <Row
        key={task.id}
        title={task.title}
        titleDot={isNew ? t.primary : undefined}
        subtitle={details.join(' · ') || undefined}
        subtitleColor={task.due_on && dueColor(task.due_on) ? t.palette[dueColor(task.due_on)!] : undefined}
        done={task.status === 'done'}
        leading={<Checkbox checked={task.status === 'done'} disabled={!canCheck} onPress={() => toggle(task)} label={`${task.status === 'done' ? 'Uncheck' : 'Complete'} ${task.title}`} />}
        trailing={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {task.status === 'pending' && <Text style={{ fontSize: 12, color: t.warning, fontWeight: '600' }}>Waiting for approval</Text>}
            {flag && task.priority && (
              <Ionicons name="flag" size={15} color={flag} accessibilityLabel={`${PRIORITY_LABEL[task.priority]} priority`} />
            )}
            {task.recurrence && <Ionicons name="repeat" size={15} color={t.textSubtle} />}
            {assignee && <Avatar name={assignee.display_name} color={assignee.color} size={24} />}
          </View>
        }
        onPress={isAdult || isNew ? () => openTask(task) : undefined}
      />
    );
  };

  return (
    <Screen>
      <TitleRow
        title={<Title>To-dos</Title>}
        action={
          isAdult ? (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/lists', params: { kind: 'todo' } })} hitSlop={8}>
              <Body muted>Edit lists</Body>
            </Pressable>
          ) : undefined
        }
      />

      <PillRow>
        <Pill label="My tasks" selected={selected === MINE} onPress={() => setFilter(MINE)} leading={<Ionicons name="person" size={13} color={selected === MINE ? t.primaryText : t.palette.blue} />} />
        {data.lists.map((l, i) => (
          <Pill key={l.id} label={l.name} dot={listColor(t, i)} selected={l.id === selected} onPress={() => setFilter(l.id)} />
        ))}
      </PillRow>

      {data.lists.length > 0 && (
        <View style={{ gap: space.sm }}>
          <AddBar placeholder={selected === MINE ? 'Add a task for me' : `Add to ${list?.name ?? 'list'}`} onSubmit={add} />
          {!isAdult && <Body muted>Tasks you add will show up once a grown-up approves them.</Body>}
          <ErrorText>{error}</ErrorText>
        </View>
      )}

      {open.length === 0 ? (
        <EmptyState
          icon="checkmark-done-outline"
          title={selected === MINE ? 'Nothing assigned to you' : 'All done'}
          message={selected === MINE ? 'Tasks assigned to you from any list show up here.' : 'Add a task above. Tap a task to set who does it, when, and how often.'}
        />
      ) : (
        <Group>{open.map(taskRow)}</Group>
      )}

      {done.length > 0 && (
        <>
          <Pressable accessibilityRole="button" onPress={() => setShowDone(!showDone)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <SectionLabel>Completed · {done.length}</SectionLabel>
            <Ionicons name={showDone ? 'chevron-up' : 'chevron-down'} size={14} color={t.textMuted} style={{ marginTop: space.lg, marginBottom: -space.sm }} />
          </Pressable>
          {showDone && <Group>{done.slice(0, 20).map(taskRow)}</Group>}
        </>
      )}
    </Screen>
  );
}
