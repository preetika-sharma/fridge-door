import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { PillRow } from '@/components/list-bits';
import { Avatar, Body, Button, ErrorText, Header, Loading, Pill, Screen, SectionLabel, TextField } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { addDays, formatDue, today } from '@/lib/dates';
import { useHousehold } from '@/lib/household';
import { fetchLists, type ListSummary } from '@/lib/lists';
import { supabase } from '@/lib/supabase';
import { listColor, priorityColor, space, useTheme } from '@/lib/theme';
import { deleteTask, PRIORITIES, PRIORITY_LABEL, RECURRENCE_LABEL, updateTask, type Recurrence, type Task } from '@/lib/todos';

const RECURRENCES: (Recurrence | null)[] = [null, 'daily', 'weekly', 'monthly'];

export default function EditTask() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { members } = useHousehold();
  const [task, setTask] = useState<Task | null | undefined>(undefined);
  const [lists, setLists] = useState<ListSummary[]>([]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(async ({ data }) => {
        const found = (data as (Task & { household_id: string }) | null) ?? null;
        const siblings = found ? await fetchLists('todo', found.household_id) : { lists: [] };
        if (!active) return;
        setTask(found);
        setLists(siblings.lists);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (task === undefined) return <Loading />;
  if (task === null) {
    return (
      <Screen>
        <Header title="Task not found" subtitle="It may have been deleted." />
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const set = (fields: Partial<Task>) => setTask({ ...task, ...fields });
  const pending = task.status === 'pending';
  const t0 = today();
  const quickDates: { label: string; value: string | null }[] = [
    { label: 'No date', value: null },
    { label: 'Today', value: t0 },
    { label: 'Tomorrow', value: addDays(t0, 1) },
    { label: 'Next week', value: addDays(t0, 7) },
  ];
  const isQuick = quickDates.some((q) => q.value === task.due_on);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const save = (approve = false) =>
    run(() =>
      updateTask(task.id, {
        title: task.title.trim(),
        notes: task.notes.trim(),
        assignee_id: task.assignee_id,
        due_on: task.due_on,
        recurrence: task.recurrence,
        priority: task.priority,
        list_id: task.list_id,
        ...(approve ? { status: 'open' as const } : {}),
      }),
    );

  const remove = async () => {
    if (await confirm('Delete task', `Delete "${task.title}"?`, 'Delete')) run(() => deleteTask(task.id));
  };

  return (
    <Screen>
      <Header title="Edit task" />
      {pending && <Body muted>Added by a kid and waiting for approval.</Body>}
      <TextField label="Task" value={task.title} onChangeText={(title) => set({ title })} maxLength={120} />
      <TextField
        label="Notes"
        placeholder="Optional details"
        value={task.notes}
        onChangeText={(notes) => set({ notes })}
        maxLength={1000}
        multiline
        style={{ height: 88, paddingTop: space.md, textAlignVertical: 'top' }}
      />

      <SectionLabel>Priority</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        <Pill label="None" selected={!task.priority} onPress={() => set({ priority: null })} />
        {PRIORITIES.map((p) => (
          <Pill
            key={p}
            label={PRIORITY_LABEL[p]}
            selected={task.priority === p}
            onPress={() => set({ priority: p })}
            leading={<Ionicons name="flag" size={14} color={task.priority === p ? t.primaryText : (priorityColor(t, p) ?? t.textMuted)} />}
          />
        ))}
      </View>

      <SectionLabel>Who</SectionLabel>
      <View style={{ marginTop: space.sm }}>
        <PillRow>
          <Pill label="Anyone" selected={!task.assignee_id} onPress={() => set({ assignee_id: null })} />
          {members.map((m) => (
            <Pill
              key={m.profile.id}
              label={m.profile.display_name.split(' ')[0]}
              selected={task.assignee_id === m.profile.id}
              onPress={() => set({ assignee_id: m.profile.id })}
              leading={<Avatar name={m.profile.display_name} color={m.profile.color} size={20} />}
            />
          ))}
        </PillRow>
      </View>

      <SectionLabel>When</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {quickDates.map((q) => (
          <Pill
            key={q.label}
            label={q.label}
            selected={task.due_on === q.value && !showCalendar}
            onPress={() => {
              setShowCalendar(false);
              set({ due_on: q.value, recurrence: q.value ? task.recurrence : null });
            }}
          />
        ))}
        <Pill
          label={!isQuick && task.due_on ? formatDue(task.due_on) : 'Pick a date'}
          selected={showCalendar || (!isQuick && !!task.due_on)}
          onPress={() => setShowCalendar(!showCalendar)}
        />
      </View>
      {showCalendar && (
        <DatePicker
          value={task.due_on}
          onChange={(due_on) => {
            set({ due_on });
            setShowCalendar(false);
          }}
        />
      )}

      <SectionLabel>Repeat</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {RECURRENCES.map((r) => (
          <Pill
            key={r ?? 'never'}
            label={r ? RECURRENCE_LABEL[r] : 'Never'}
            selected={task.recurrence === r}
            // A repeating task needs a starting date; default to today.
            onPress={() => set({ recurrence: r, due_on: r && !task.due_on ? t0 : task.due_on })}
          />
        ))}
      </View>

      {lists.length > 1 && (
        <>
          <SectionLabel>List</SectionLabel>
          <View style={{ marginTop: space.sm }}>
            <PillRow>
              {lists.map((l, i) => (
                <Pill key={l.id} label={l.name} dot={listColor(t, i)} selected={task.list_id === l.id} onPress={() => set({ list_id: l.id })} />
              ))}
            </PillRow>
          </View>
        </>
      )}

      <View style={{ gap: space.md, marginTop: space.lg }}>
        {pending ? (
          <Button label="Approve" icon="checkmark" loading={busy} disabled={!task.title.trim()} onPress={() => save(true)} />
        ) : (
          <Button label="Save" loading={busy} disabled={!task.title.trim()} onPress={() => save()} />
        )}
        <ErrorText>{error}</ErrorText>
        <Button label={pending ? 'Reject' : 'Delete'} variant="danger" disabled={busy} onPress={remove} />
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
