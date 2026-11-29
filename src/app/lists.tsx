import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AddBar } from '@/components/list-bits';
import { Button, ErrorText, Group, Header, Loading, Row, Screen, TextField } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { useHousehold } from '@/lib/household';
import { createList, deleteList, fetchGroceryLists, fetchTodoLists, renameList, type ListKind, type ListSummary } from '@/lib/lists';
import { useLiveQuery } from '@/lib/live';
import { space, useTheme } from '@/lib/theme';

const GROCERY_TABLES = ['grocery_lists'];
const TODO_TABLES = ['todo_lists'];
const NO_LISTS: { lists: ListSummary[] } = { lists: [] };

/** Create, rename and delete shopping or to-do lists (adults only). */
export default function ManageLists() {
  const t = useTheme();
  const router = useRouter();
  const kind: ListKind = useLocalSearchParams<{ kind: string }>().kind === 'todo' ? 'todo' : 'grocery';
  const { current } = useHousehold();
  const { data, loading, reload } = useLiveQuery(
    kind === 'grocery' ? GROCERY_TABLES : TODO_TABLES,
    kind === 'grocery' ? fetchGroceryLists : fetchTodoLists,
    NO_LISTS,
  );
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<void>) {
    setError(null);
    try {
      await fn();
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(id: string, name: string) {
    const what = kind === 'grocery' ? 'items' : 'tasks';
    if (await confirm('Delete list', `Delete "${name}" and all its ${what}? This can't be undone.`, 'Delete')) {
      setEditing(null);
      run(() => deleteList(kind, id));
    }
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <Header title={kind === 'grocery' ? 'Shopping lists' : 'To-do lists'} subtitle={kind === 'grocery' ? 'For example, one list per store: groceries, Costco, pharmacy.' : undefined} />
      <Group>
        {data.lists.map((l) =>
          editing?.id === l.id ? (
            <View key={l.id} style={{ padding: space.lg, gap: space.md }}>
              <TextField value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} maxLength={40} autoFocus />
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Button
                    label="Save"
                    disabled={!editing.name.trim()}
                    onPress={() => {
                      setEditing(null);
                      run(() => renameList(kind, l.id, editing.name));
                    }}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button label="Cancel" variant="secondary" onPress={() => setEditing(null)} />
                </View>
              </View>
              {data.lists.length > 1 && <Button label="Delete list" variant="danger" onPress={() => remove(l.id, l.name)} />}
            </View>
          ) : (
            <Row
              key={l.id}
              title={l.name}
              trailing={<Ionicons name="pencil" size={16} color={t.textSubtle} />}
              onPress={() => setEditing({ id: l.id, name: l.name })}
            />
          ),
        )}
      </Group>
      <AddBar
        placeholder="New list name"
        onSubmit={(name) => current && run(() => createList(kind, current.id, name.slice(0, 40), data.lists.length))}
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Done" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
