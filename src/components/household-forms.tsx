import { useState } from 'react';
import { View } from 'react-native';

import { Body, Button, ErrorText, TextField } from '@/components/ui';
import { useHousehold } from '@/lib/household';
import { normalizeCode } from '@/lib/invites';
import { supabase } from '@/lib/supabase';
import { space } from '@/lib/theme';

export function CreateHouseholdForm({ onDone }: { onDone?: (householdId: string) => void }) {
  const { refresh, select } = useHousehold();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc('create_household', { p_name: name.trim() });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    await select(data as string);
    await refresh();
    setBusy(false);
    onDone?.(data as string);
  }

  return (
    <View style={{ gap: space.md }}>
      <TextField
        label="Household name"
        placeholder="e.g. The Sharma Home"
        value={name}
        onChangeText={setName}
        maxLength={60}
        onSubmitEditing={() => name.trim() && create()}
      />
      <Button label="Create household" loading={busy} disabled={!name.trim()} onPress={create} />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function JoinHouseholdForm({ initialCode = '', onDone }: { initialCode?: string; onDone?: (householdId: string) => void }) {
  const { refresh, select } = useHousehold();
  const [code, setCode] = useState(normalizeCode(initialCode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join() {
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc('join_household', { p_code: code });
    if (error) {
      setError(error.message);
      setBusy(false);
      return;
    }
    await select(data as string);
    await refresh();
    setBusy(false);
    onDone?.(data as string);
  }

  return (
    <View style={{ gap: space.md }}>
      <TextField
        label="Invite code"
        placeholder="ABC234"
        value={code}
        onChangeText={(v) => setCode(normalizeCode(v))}
        autoCapitalize="characters"
        autoCorrect={false}
        style={{ fontSize: 18, letterSpacing: 4, fontWeight: '600' }}
      />
      <Body muted>Ask someone in the household for their 6-character code.</Body>
      <Button label="Join household" loading={busy} disabled={code.length !== 6} onPress={join} />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
