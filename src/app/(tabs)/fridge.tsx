import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AddBar } from '@/components/list-bits';
import { Body, Checkbox, EmptyState, ErrorText, Group, Header, Loading, Row, Screen, SectionLabel } from '@/components/ui';
import { guessCategory } from '@/lib/categories';
import { confirm, notify } from '@/lib/confirm';
import { addFridgeItems, EMPTY_FRIDGE, expiryLabel, fetchFridge, finishFridgeItem, freshness, suggestExpiry, type FridgeItem, type Freshness } from '@/lib/fridge';
import { addGroceryItem } from '@/lib/grocery';
import { useHousehold } from '@/lib/household';
import { fetchLists } from '@/lib/lists';
import { useLiveQuery } from '@/lib/live';
import { space, useTheme, type PaletteColor } from '@/lib/theme';

const TABLES = ['fridge_items'];

const SECTIONS: { key: Freshness; label: string; color: PaletteColor | null }[] = [
  { key: 'expired', label: 'Expired', color: 'red' },
  { key: 'soon', label: 'Use soon', color: 'orange' },
  { key: 'fresh', label: 'Fresh', color: 'green' },
  { key: 'none', label: 'No date', color: null },
];

export default function Fridge() {
  const t = useTheme();
  const router = useRouter();
  const { current, isAdult } = useHousehold();
  const { data, loading, update, reload } = useLiveQuery(TABLES, fetchFridge, EMPTY_FRIDGE);
  const [error, setError] = useState<string | null>(null);

  async function add(name: string) {
    if (!current) return;
    setError(null);
    const category = guessCategory(name);
    try {
      await addFridgeItems(current.id, [{ name: name.slice(0, 80), category, expiresOn: suggestExpiry(name, category) }]);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function usedUp(item: FridgeItem) {
    update((d) => ({ ...d, items: d.items.filter((i) => i.id !== item.id) }));
    try {
      await finishFridgeItem(item.id, 'used');
    } catch (e) {
      notify('Couldn’t update', (e as Error).message);
      reload();
      return;
    }
    if (!current) return;
    if (await confirm('Add to shopping?', `Add ${item.name} to your shopping list?`, 'Add')) {
      try {
        const { lists } = await fetchLists('grocery', current.id);
        if (lists[0]) await addGroceryItem({ listId: lists[0].id, name: item.name, category: item.category, pending: !isAdult });
      } catch (e) {
        notify('Couldn’t add to shopping', (e as Error).message);
      }
    }
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <Header title="Fridge" />

      {isAdult ? (
        <View style={{ gap: space.sm }}>
          <AddBar placeholder="Add to the fridge" onSubmit={add} />
          <ErrorText>{error}</ErrorText>
        </View>
      ) : (
        <Body muted>Tap the circle when you finish something.</Body>
      )}

      {data.items.length === 0 && (
        <EmptyState
          icon="snow-outline"
          title="The fridge is empty"
          message={isAdult ? 'Add what’s inside, or move things in after shopping. Expiry dates are filled in for you.' : 'Nothing has been added yet.'}
        />
      )}

      {SECTIONS.map(({ key, label, color }) => {
        const items = data.items.filter((i) => freshness(i.expires_on) === key);
        if (items.length === 0) return null;
        const tone = color ? t.palette[color] : undefined;
        return (
          <View key={key} style={{ gap: space.lg }}>
            <SectionLabel dot={tone ?? t.textSubtle}>
              {label} · {items.length}
            </SectionLabel>
            <Group>
              {items.map((item) => (
                <Row
                  key={item.id}
                  title={item.name}
                  subtitle={[expiryLabel(item.expires_on), item.quantity].filter(Boolean).join(' · ')}
                  subtitleColor={key === 'fresh' ? undefined : tone}
                  leading={<Checkbox checked={false} onPress={() => usedUp(item)} label={`Mark ${item.name} used up`} />}
                  chevron={isAdult}
                  onPress={isAdult ? () => router.push({ pathname: '/fridge-item/[id]', params: { id: item.id } }) : undefined}
                />
              ))}
            </Group>
          </View>
        );
      })}

      {isAdult && data.items.length > 0 && <Body muted style={{ textAlign: 'center', marginTop: space.sm }}>Tap the circle when something is used up.</Body>}
    </Screen>
  );
}
