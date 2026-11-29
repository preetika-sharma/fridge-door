import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { PillRow } from '@/components/list-bits';
import { Body, Button, ErrorText, Header, Loading, Pill, Screen, SectionLabel, TextField } from '@/components/ui';
import { CATEGORIES } from '@/lib/categories';
import { confirm } from '@/lib/confirm';
import { deleteGroceryItem, rememberItem, updateGroceryItem, type GroceryItem, type GroceryList } from '@/lib/grocery';
import { useHousehold } from '@/lib/household';
import { fetchLists } from '@/lib/lists';
import { supabase } from '@/lib/supabase';
import { listColor, space, useTheme } from '@/lib/theme';

export default function EditItem() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { current } = useHousehold();
  const [item, setItem] = useState<GroceryItem | null | undefined>(undefined);
  const [lists, setLists] = useState<GroceryList[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('grocery_items')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(async ({ data }) => {
        const found = (data as (GroceryItem & { household_id: string }) | null) ?? null;
        const siblings = found ? await fetchLists('grocery', found.household_id) : { lists: [] };
        if (!active) return;
        setItem(found);
        setLists(siblings.lists);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (item === undefined) return <Loading />;
  if (item === null) {
    return (
      <Screen>
        <Header title="Item not found" subtitle="It may have been removed." />
        <Button label="Back" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const set = (fields: Partial<GroceryItem>) => setItem({ ...item, ...fields });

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
    run(async () => {
      if (!item) return;
      await updateGroceryItem(item.id, {
        name: item.name.trim(),
        quantity: item.quantity.trim(),
        note: item.note.trim(),
        category: item.category,
        list_id: item.list_id,
        ...(approve ? { status: 'open' as const } : {}),
      });
      if (current) await rememberItem(current.id, item.name, item.category);
    });

  const remove = async () => {
    if (await confirm('Delete item', `Remove ${item.name} from the list?`, 'Delete')) run(() => deleteGroceryItem(item.id));
  };

  const pending = item.status === 'pending';

  return (
    <Screen>
      <Header title="Edit item" />
      {pending && <Body muted>Added by a kid and waiting for approval.</Body>}
      <TextField label="Name" value={item.name} onChangeText={(name) => set({ name })} maxLength={80} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <TextField label="Quantity" placeholder="e.g. 2 lbs" value={item.quantity} onChangeText={(quantity) => set({ quantity })} maxLength={30} />
        </View>
        <View style={{ flex: 2 }}>
          <TextField label="Note" placeholder="e.g. the organic one" value={item.note} onChangeText={(note) => set({ note })} maxLength={200} />
        </View>
      </View>

      <SectionLabel>Aisle</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {CATEGORIES.map((c) => (
          <Pill key={c} label={c} selected={item.category === c} onPress={() => set({ category: c })} />
        ))}
      </View>

      {lists.length > 1 && (
        <>
          <SectionLabel>List</SectionLabel>
          <View style={{ marginTop: space.sm }}>
            <PillRow>
              {lists.map((l, i) => (
                <Pill key={l.id} label={l.name} dot={listColor(t, i)} selected={item.list_id === l.id} onPress={() => set({ list_id: l.id })} />
              ))}
            </PillRow>
          </View>
        </>
      )}

      <View style={{ gap: space.md, marginTop: space.lg }}>
        {pending ? (
          <Button label="Approve" icon="checkmark" loading={busy} disabled={!item.name.trim()} onPress={() => save(true)} />
        ) : (
          <Button label="Save" loading={busy} disabled={!item.name.trim()} onPress={() => save()} />
        )}
        <ErrorText>{error}</ErrorText>
        <Button label={pending ? 'Reject' : 'Delete'} variant="danger" disabled={busy} onPress={remove} />
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
