import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { fromISODate, toISODate, today } from '@/lib/dates';
import { radius, space, useTheme } from '@/lib/theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Minimal month calendar. Works the same on iOS and web (no native picker needed). */
export function DatePicker({ value, onChange }: { value: string | null; onChange: (iso: string) => void }) {
  const t = useTheme();
  const start = fromISODate(value ?? today());
  const [month, setMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));

  const firstWeekday = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISODate(new Date(month.getFullYear(), month.getMonth(), i + 1))),
  ];
  while (cells.length % 7) cells.push(null);
  const todayIso = today();

  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <View style={{ backgroundColor: t.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => shift(-1)} hitSlop={8} style={{ padding: space.sm }}>
          <Ionicons name="chevron-back" size={18} color={t.text} />
        </Pressable>
        <Text style={{ fontSize: 15, fontWeight: '600', color: t.text }}>
          {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => shift(1)} hitSlop={8} style={{ padding: space.sm }}>
          <Ionicons name="chevron-forward" size={18} color={t.text} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: t.textSubtle }}>
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {cells.slice(row * 7, row * 7 + 7).map((iso, i) => {
            if (!iso) return <View key={i} style={{ flex: 1, height: 38 }} />;
            const selected = iso === value;
            const isToday = iso === todayIso;
            return (
              <Pressable
                key={iso}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={fromISODate(iso).toDateString()}
                onPress={() => onChange(iso)}
                style={{ flex: 1, height: 38, alignItems: 'center', justifyContent: 'center' }}
              >
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? t.primary : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: isToday ? '700' : '400', color: selected ? t.primaryText : isToday ? t.accent : t.text }}>
                    {Number(iso.slice(8))}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
