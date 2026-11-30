import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Checkbox, EmptyState, ErrorText, Group, Header, Loading, Row, Screen } from '@/components/ui';
import { addFridgeItems, expiryLabel, PERISHABLE, suggestExpiry } from '@/lib/fridge';
import { clearDoneItems, EMPTY_GROCERY, fetchGrocery } from '@/lib/grocery';
import { useHousehold } from '@/lib/household';
import { useLiveQuery } from '@/lib/live';
import { space } from '@/lib/theme';

const TABLES = ['grocery_lists', 'grocery_items'];

/** After shopping: move bought items into the fridge, then clear the cart. */
export default function StockUp() {
  const router = useRouter();
  const { listId } = useLocalSearchParams<{ listId: string }>();
  const { current } = useHousehold();
  const { data, loading } = useLiveQuery(TABLES, fetchGrocery, EMPTY_GROCERY);
  const bought = useMemo(() => data.items.filter((i) => i.list_id === listId && i.status === 'done'), [data.items, listId]);
  // Items the user has toggled away from the default (perishables start ticked).
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPicked = (id: string, category: string) => PERISHABLE.has(category) !== flipped.has(id);
  const picked = bought.filter((i) => isPicked(i.id, i.category));

  function toggle(id: string) {
    const next = new Set(flipped);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFlipped(next);
  }

  async function finish(moveToFridge: boolean) {
    if (!current) return;
    setBusy(true);
    setError(null);
    try {
      if (moveToFridge) {
        await addFridgeItems(
          current.id,
          picked.map((i) => ({ name: i.name, quantity: i.quantity, category: i.category, expiresOn: suggestExpiry(i.name, i.category) })),
        );
      }
      await clearDoneItems(listId);
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <Header title="Done shopping?" subtitle="Tick what's going in the fridge. Expiry dates are filled in; you can change them later." />
      {bought.length === 0 ? (
        <EmptyState icon="cart-outline" title="Nothing in the cart" message="Check items off while you shop, then come back here." />
      ) : (
        <Group>
          {bought.map((i) => {
            const on = isPicked(i.id, i.category);
            const expires = suggestExpiry(i.name, i.category);
            return (
              <Row
                key={i.id}
                title={i.name}
                subtitle={on ? expiryLabel(expires) : i.category}
                leading={<Checkbox checked={on} onPress={() => toggle(i.id)} label={`${on ? 'Don’t add' : 'Add'} ${i.name} to the fridge`} />}
                onPress={() => toggle(i.id)}
              />
            );
          })}
        </Group>
      )}
      <View style={{ gap: space.md }}>
        <Button
          label={picked.length ? `Add ${picked.length} to fridge and clear cart` : 'Clear cart'}
          icon={picked.length ? 'snow-outline' : undefined}
          loading={busy}
          disabled={bought.length === 0}
          onPress={() => finish(picked.length > 0)}
        />
        {picked.length > 0 && <Button label="Just clear the cart" variant="secondary" disabled={busy} onPress={() => finish(false)} />}
        <ErrorText>{error}</ErrorText>
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
