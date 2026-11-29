import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar, Button, EmptyState, ErrorText, Group, Header, Loading, Row, Screen, SectionLabel } from '@/components/ui';
import { approve, fetchPending, reject, type PendingRequest } from '@/lib/approvals';
import { useHousehold } from '@/lib/household';
import { useLiveQuery } from '@/lib/live';
import { space, useTheme } from '@/lib/theme';

const TABLES = ['grocery_items', 'tasks'];
const NONE: PendingRequest[] = [];

/** Kids' shopping items and tasks waiting for an adult. */
export default function Approvals() {
  const t = useTheme();
  const router = useRouter();
  const { members } = useHousehold();
  const { data, loading, update, reload } = useLiveQuery(TABLES, fetchPending, NONE);
  const [error, setError] = useState<string | null>(null);
  const memberById = useMemo(() => new Map(members.map((m) => [m.profile.id, m.profile])), [members]);

  async function decide(request: PendingRequest, ok: boolean) {
    setError(null);
    update((d) => d.filter((r) => r.id !== request.id));
    try {
      await (ok ? approve(request) : reject(request));
    } catch (e) {
      setError((e as Error).message);
      reload();
    }
  }

  if (loading) return <Loading />;

  const groups: { label: string; kind: PendingRequest['kind'] }[] = [
    { label: 'Shopping', kind: 'grocery' },
    { label: 'To-dos', kind: 'task' },
  ];

  return (
    <Screen>
      <Header title="Approvals" subtitle="Things kids added. Approve to add them to the list." />
      {data.length === 0 && <EmptyState icon="checkmark-circle-outline" title="Nothing waiting" message="When kids add shopping items or tasks, they'll show up here." />}
      {groups.map(({ label, kind }) => {
        const requests = data.filter((r) => r.kind === kind);
        if (requests.length === 0) return null;
        return (
          <View key={kind} style={{ gap: space.lg }}>
            <SectionLabel>{label}</SectionLabel>
            <Group>
              {requests.map((r) => {
                const kid = memberById.get(r.createdBy);
                return (
                  <Row
                    key={r.id}
                    title={r.title}
                    subtitle={[kid?.display_name.split(' ')[0], r.listName].filter(Boolean).join(' · ')}
                    leading={kid ? <Avatar name={kid.display_name} color={kid.color} size={28} /> : undefined}
                    trailing={
                      <View style={{ flexDirection: 'row', gap: space.lg }}>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Reject ${r.title}`} onPress={() => decide(r, false)} hitSlop={8}>
                          <Ionicons name="close-circle-outline" size={28} color={t.textMuted} />
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Approve ${r.title}`} onPress={() => decide(r, true)} hitSlop={8}>
                          <Ionicons name="checkmark-circle" size={28} color={t.success} />
                        </Pressable>
                      </View>
                    }
                  />
                );
              })}
            </Group>
          </View>
        );
      })}
      <ErrorText>{error}</ErrorText>
      <Button label="Done" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
