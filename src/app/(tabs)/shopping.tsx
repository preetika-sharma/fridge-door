import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AddBar, PillRow, TitleRow } from '@/components/list-bits';
import { Body, Checkbox, EmptyState, ErrorText, Group, Loading, Pill, Row, Screen, SectionLabel, Title } from '@/components/ui';
import { CATEGORY_COLOR, categoryRank, guessCategory, nameKey } from '@/lib/categories';
import { notify } from '@/lib/confirm';
import { addGroceryItem, clearDoneItems, EMPTY_GROCERY, fetchGrocery, rememberItem, updateGroceryItem, type GroceryItem } from '@/lib/grocery';
import { useHousehold } from '@/lib/household';
import { useLiveQuery } from '@/lib/live';
import { listColor, space, useTheme } from '@/lib/theme';

const TABLES = ['grocery_lists', 'grocery_items'];

export default function Shopping() {
  const t = useTheme();
  const router = useRouter();
  const { current, isAdult } = useHousehold();
  const { data, loading, update, reload } = useLiveQuery(TABLES, fetchGrocery, EMPTY_GROCERY);
  const [pickedListId, setPickedListId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const list = data.lists.find((l) => l.id === pickedListId) ?? data.lists[0];
  const items = useMemo(() => data.items.filter((i) => i.list_id === list?.id), [data.items, list?.id]);
  const toBuy = items.filter((i) => i.status !== 'done');
  const inCart = items.filter((i) => i.status === 'done');

  const sections = useMemo(() => {
    const byCategory = new Map<string, GroceryItem[]>();
    for (const item of toBuy) byCategory.set(item.category, [...(byCategory.get(item.category) ?? []), item]);
    return [...byCategory.entries()].sort(([a], [b]) => categoryRank(a) - categoryRank(b));
  }, [toBuy]);

  // Autocomplete from things the household has bought before, skipping what's already on the list.
  const suggestions = useMemo(() => {
    const q = nameKey(draft);
    if (!q) return [];
    const onList = new Set(toBuy.map((i) => nameKey(i.name)));
    return data.catalog.filter((c) => c.name_key.startsWith(q) && c.name_key !== q && !onList.has(c.name_key)).slice(0, 4);
  }, [draft, data.catalog, toBuy]);

  async function add(name: string) {
    if (!list || !current) return;
    setDraft('');
    setError(null);
    const known = data.catalog.find((c) => c.name_key === nameKey(name));
    const category = known?.category ?? guessCategory(name);
    try {
      await addGroceryItem({ listId: list.id, name: known?.name ?? name, category, pending: !isAdult });
      if (isAdult) rememberItem(current.id, known?.name ?? name, category);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function toggle(item: GroceryItem) {
    const status = item.status === 'done' ? 'open' : 'done';
    update((d) => ({ ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, status } : i)) }));
    try {
      await updateGroceryItem(item.id, { status });
    } catch (e) {
      notify('Couldn’t update item', (e as Error).message);
      reload();
    }
  }

  async function clearCart() {
    if (!list) return;
    update((d) => ({ ...d, items: d.items.filter((i) => !(i.list_id === list.id && i.status === 'done')) }));
    try {
      await clearDoneItems(list.id);
    } catch (e) {
      notify('Couldn’t clear items', (e as Error).message);
      reload();
    }
  }

  if (loading) return <Loading />;

  const itemRow = (item: GroceryItem) => (
    <Row
      key={item.id}
      title={item.name}
      subtitle={[item.quantity, item.note].filter(Boolean).join(' · ') || undefined}
      done={item.status === 'done'}
      leading={
        <Checkbox
          checked={item.status === 'done'}
          disabled={!isAdult || item.status === 'pending'}
          onPress={() => toggle(item)}
          label={`${item.status === 'done' ? 'Uncheck' : 'Check off'} ${item.name}`}
        />
      }
      trailing={item.status === 'pending' ? <Text style={{ fontSize: 12, color: t.warning, fontWeight: '600' }}>Waiting for approval</Text> : undefined}
      onPress={isAdult ? () => router.push({ pathname: '/item/[id]', params: { id: item.id } }) : undefined}
    />
  );

  return (
    <Screen>
      <TitleRow
        title={<Title>Shopping</Title>}
        action={
          isAdult ? (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/lists', params: { kind: 'grocery' } })} hitSlop={8}>
              <Body muted>Edit lists</Body>
            </Pressable>
          ) : undefined
        }
      />

      {data.lists.length > 1 && (
        <PillRow>
          {data.lists.map((l, i) => (
            <Pill key={l.id} label={l.name} dot={listColor(t, i)} selected={l.id === list?.id} onPress={() => setPickedListId(l.id)} />
          ))}
        </PillRow>
      )}

      {list ? (
        <>
          <View style={{ gap: space.sm }}>
            <AddBar placeholder={`Add to ${list.name}`} value={draft} onChangeText={setDraft} onSubmit={add} />
            {suggestions.length > 0 && (
              <PillRow>
                {suggestions.map((s) => (
                  <Pill key={s.name_key} label={s.name} onPress={() => add(s.name)} />
                ))}
              </PillRow>
            )}
            {!isAdult && <Body muted>Items you add will show up once a grown-up approves them.</Body>}
            <ErrorText>{error}</ErrorText>
          </View>

          {toBuy.length === 0 && inCart.length === 0 ? (
            <EmptyState icon="cart-outline" title="Nothing on the list" message="Add what you need. Items are sorted by aisle automatically." />
          ) : null}

          {sections.map(([category, sectionItems]) => (
            <View key={category} style={{ gap: space.lg }}>
              <SectionLabel dot={t.palette[CATEGORY_COLOR[category] ?? 'blue']}>{category}</SectionLabel>
              <Group>{sectionItems.map(itemRow)}</Group>
            </View>
          ))}

          {inCart.length > 0 && (
            <View style={{ gap: space.lg }}>
              <TitleRow
                title={<SectionLabel>In the cart · {inCart.length}</SectionLabel>}
                action={
                  isAdult ? (
                    <Pressable accessibilityRole="button" onPress={clearCart} hitSlop={8} style={{ marginTop: space.lg, marginBottom: -space.sm }}>
                      <Text style={{ fontSize: 13, fontWeight: '500', color: t.accent }}>Clear</Text>
                    </Pressable>
                  ) : undefined
                }
              />
              <Group>{inCart.map(itemRow)}</Group>
            </View>
          )}
        </>
      ) : (
        <EmptyState icon="cart-outline" title="No lists yet" message={isAdult ? 'Create a list to get started.' : 'Ask a grown-up to create a list.'} />
      )}
    </Screen>
  );
}
