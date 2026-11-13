import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, Text, View } from 'react-native';

import { Body, Button, ErrorText, Header, Screen, SegmentedControl } from '@/components/ui';
import { useHousehold } from '@/lib/household';
import { inviteLink } from '@/lib/invites';
import { supabase } from '@/lib/supabase';
import { radius, space, useTheme } from '@/lib/theme';
import { ROLE_LABEL, type Role } from '@/lib/types';

const ROLE_HELP: Record<Role, string> = {
  admin: 'Full control, including members and settings.',
  adult: 'Can add, edit and delete everything, and approve kid requests.',
  kid: 'Can check off their own tasks and suggest items. Can’t delete anything.',
};

export default function Invite() {
  const t = useTheme();
  const router = useRouter();
  const { current, isAdmin } = useHousehold();
  const [role, setRole] = useState<Role>('adult');
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const roles: Role[] = isAdmin ? ['adult', 'kid', 'admin'] : ['adult', 'kid'];

  async function generate() {
    if (!current) return;
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc('create_invite', { p_household: current.id, p_role: role });
    setBusy(false);
    if (error) setError(error.message);
    else setCode(data as string);
  }

  const link = code ? inviteLink(code) : '';
  const message = code ? `Join "${current?.name}" on Fridge Door: ${link}\nOr enter code ${code}` : '';

  async function copy() {
    await Clipboard.setStringAsync(message);
    setCopied(true);
  }

  async function share() {
    if (Platform.OS === 'web' && !navigator.share) return copy();
    await Share.share({ message });
  }

  return (
    <Screen>
      <Header title="Invite someone" subtitle={`They'll join ${current?.name ?? 'your household'}.`} />

      {!code ? (
        <>
          <SegmentedControl options={roles.map((r) => ({ value: r, label: ROLE_LABEL[r] }))} value={role} onChange={setRole} />
          <Body muted>{ROLE_HELP[role]}</Body>
          <Button label="Create invite" loading={busy} onPress={generate} />
          <ErrorText>{error}</ErrorText>
        </>
      ) : (
        <>
          <View style={{ backgroundColor: t.surface, borderRadius: radius.lg, paddingVertical: space.xl, alignItems: 'center', gap: space.sm }}>
            <Text selectable style={{ fontSize: 34, fontWeight: '600', letterSpacing: 8, color: t.text }}>
              {code}
            </Text>
            <Body muted>
              {ROLE_LABEL[role]} · single use · expires in 7 days
            </Body>
          </View>
          <Button label="Share invite" icon="share-outline" onPress={share} />
          <Button label={copied ? 'Copied' : 'Copy link'} icon={copied ? 'checkmark' : 'copy-outline'} variant="secondary" onPress={copy} />
          <Button
            label="Create another"
            variant="ghost"
            onPress={() => {
              setCode(null);
              setCopied(false);
            }}
          />
        </>
      )}
      <Button label="Done" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
