import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { DatePicker } from '@/components/date-picker';
import { Button, ErrorText, Header, Loading, Pill, Screen, SectionLabel, TextField } from '@/components/ui';
import { CATEGORIES } from '@/lib/categories';
import { confirm } from '@/lib/confirm';
import { addDays, today } from '@/lib/dates';
import { deleteFridgeItem, expiryLabel, finishFridgeItem, updateFridgeItem, type FridgeItem } from '@/lib/fridge';
import { supabase } from '@/lib/supabase';
import { space } from '@/lib/theme';

export default function EditFridgeItem() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<FridgeItem | null | undefined>(undefined);
  const [showCalendar, setShowCalendar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from('fridge_items')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setItem((data as FridgeItem | null) ?? null);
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

  const set = (fields: Partial<FridgeItem>) => setItem({ ...item, ...fields });
  const t0 = today();
  const quickDates: { label: string; value: string | null }[] = [
    { label: 'No date', value: null },
    { label: 'Tomorrow', value: addDays(t0, 1) },
    { label: '3 days', value: addDays(t0, 3) },
    { label: '1 week', value: addDays(t0, 7) },
    { label: '2 weeks', value: addDays(t0, 14) },
  ];
  const isQuick = quickDates.some((q) => q.value === item.expires_on);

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

  const save = () =>
    run(() =>
      updateFridgeItem(item.id, {
        name: item.name.trim(),
        quantity: item.quantity.trim(),
        category: item.category,
        expires_on: item.expires_on,
      }),
    );

  const remove = async () => {
    if (await confirm('Delete item', `Remove ${item.name} without marking it used or tossed?`, 'Delete')) run(() => deleteFridgeItem(item.id));
  };

  return (
    <Screen>
      <Header title="Edit item" />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 2 }}>
          <TextField label="Name" value={item.name} onChangeText={(name) => set({ name })} maxLength={80} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Quantity" placeholder="e.g. half" value={item.quantity} onChangeText={(quantity) => set({ quantity })} maxLength={30} />
        </View>
      </View>

      <SectionLabel>Expires · {expiryLabel(item.expires_on).replace(/^Expires /, '')}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {quickDates.map((q) => (
          <Pill
            key={q.label}
            label={q.label}
            selected={item.expires_on === q.value && !showCalendar}
            onPress={() => {
              setShowCalendar(false);
              set({ expires_on: q.value });
            }}
          />
        ))}
        <Pill label="Pick a date" selected={showCalendar || (!isQuick && !!item.expires_on)} onPress={() => setShowCalendar(!showCalendar)} />
      </View>
      {showCalendar && (
        <DatePicker
          value={item.expires_on}
          onChange={(expires_on) => {
            set({ expires_on });
            setShowCalendar(false);
          }}
        />
      )}

      <SectionLabel>Type</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {CATEGORIES.map((c) => (
          <Pill key={c} label={c} selected={item.category === c} onPress={() => set({ category: c })} />
        ))}
      </View>

      <View style={{ gap: space.md, marginTop: space.lg }}>
        <Button label="Save" loading={busy} disabled={!item.name.trim()} onPress={save} />
        <ErrorText>{error}</ErrorText>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Button label="Used up" icon="checkmark" variant="secondary" disabled={busy} onPress={() => run(() => finishFridgeItem(item.id, 'used'))} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Tossed" icon="trash-outline" variant="secondary" disabled={busy} onPress={() => run(() => finishFridgeItem(item.id, 'tossed'))} />
          </View>
        </View>
        <Button label="Delete" variant="danger" disabled={busy} onPress={remove} />
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
