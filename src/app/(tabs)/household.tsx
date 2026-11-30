import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar, Button, ErrorText, Group, Header, Row, Screen, SectionLabel, SegmentedControl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { confirm, notify } from '@/lib/confirm';
import { useHousehold } from '@/lib/household';
import { supabase } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';
import { ROLE_LABEL, type Member, type Role } from '@/lib/types';

export default function HouseholdScreen() {
  const t = useTheme();
  const router = useRouter();
  const { session, signOut } = useAuth();
  const { households, current, members, isAdult, isAdmin, select, refresh } = useHousehold();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const myId = session?.user.id;

  async function rpc(fn: 'set_member_role' | 'remove_member', args: Record<string, unknown>) {
    setError(null);
    const { error } = await supabase.rpc(fn, args);
    if (error) {
      setError(error.message);
      return false;
    }
    await refresh();
    return true;
  }

  async function changeRole(member: Member, role: Role) {
    if (!current || role === member.role) return;
    await rpc('set_member_role', { p_household: current.id, p_user: member.profile.id, p_role: role });
  }

  async function remove(member: Member) {
    if (!current) return;
    const ok = await confirm('Remove member', `Remove ${member.profile.display_name} from ${current.name}?`, 'Remove');
    if (ok && (await rpc('remove_member', { p_household: current.id, p_user: member.profile.id }))) setExpanded(null);
  }

  async function leave() {
    if (!current || !myId) return;
    const ok = await confirm('Leave household', `You'll lose access to ${current.name}'s lists.`, 'Leave');
    if (!ok) return;
    const { error } = await supabase.rpc('remove_member', { p_household: current.id, p_user: myId });
    if (error) notify('Can’t leave yet', error.message);
    else await refresh();
  }

  async function deleteHousehold() {
    if (!current) return;
    const others = members.length - 1;
    const who = others > 0 ? ` for all ${members.length} members` : '';
    const ok = await confirm(
      `Delete ${current.name}?`,
      `This permanently deletes every list, task, shopping item and fridge item in ${current.name}${who}. It can't be undone.`,
      'Delete',
    );
    if (!ok) return;
    const { error } = await supabase.rpc('delete_household', { p_household: current.id });
    if (error) notify('Couldn’t delete', error.message);
    else await refresh();
  }

  return (
    <Screen>
      <Header title={current?.name ?? 'Household'} subtitle={`${members.length} ${members.length === 1 ? 'member' : 'members'}`} />

      {households.length > 1 && (
        <>
          <SectionLabel>Households</SectionLabel>
          <Group>
            {households.map((h) => (
              <Row key={h.id} title={h.name} checked={h.id === current?.id} onPress={() => select(h.id)} />
            ))}
          </Group>
        </>
      )}

      <SectionLabel>Members</SectionLabel>
      <Group>
        {members.map((m) => {
          const isMe = m.profile.id === myId;
          const canManage = isAdmin && !isMe;
          const open = expanded === m.profile.id;
          return (
            <View key={m.profile.id}>
              <Row
                title={isMe ? `${m.profile.display_name} (you)` : m.profile.display_name}
                leading={<Avatar name={m.profile.display_name} color={m.profile.color} />}
                detail={ROLE_LABEL[m.role]}
                trailing={canManage ? <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.textSubtle} /> : undefined}
                onPress={canManage ? () => setExpanded(open ? null : m.profile.id) : undefined}
              />
              {open && (
                <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.sm }}>
                  <SegmentedControl
                    onSurface
                    options={(['admin', 'adult', 'kid'] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
                    value={m.role}
                    onChange={(r) => changeRole(m, r)}
                  />
                  <Button label="Remove from household" variant="danger" onPress={() => remove(m)} />
                </View>
              )}
            </View>
          );
        })}
        {isAdult && <Row title="Invite someone" icon="add" tone="accent" onPress={() => router.push('/invite')} />}
      </Group>
      <ErrorText>{error}</ErrorText>

      <SectionLabel>Account</SectionLabel>
      <Group>
        <Row title="Edit profile" icon="person-outline" chevron onPress={() => router.push('/profile')} />
        <Row title="Create or join a household" icon="home-outline" chevron onPress={() => router.push('/new-household')} />
        <Row title="Sign out" icon="log-out-outline" onPress={signOut} />
      </Group>
      {(members.length > 1 || isAdmin) && (
        <Group>
          {/* The only member can't leave (it would orphan the household); they delete it instead. */}
          {members.length > 1 && <Row title={`Leave ${current?.name ?? 'household'}`} icon="exit-outline" tone="danger" onPress={leave} />}
          {isAdmin && <Row title={`Delete ${current?.name ?? 'household'}`} icon="trash-outline" tone="danger" onPress={deleteHousehold} />}
        </Group>
      )}
    </Screen>
  );
}
