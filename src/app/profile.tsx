import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar, Body, Button, ErrorText, Header, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useHousehold } from '@/lib/household';
import { supabase } from '@/lib/supabase';
import { MEMBER_COLORS, space } from '@/lib/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { session, profile, refreshProfile } = useAuth();
  const { refresh } = useHousehold();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [color, setColor] = useState(profile?.color ?? MEMBER_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!session) return;
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ display_name: name.trim(), color }).eq('id', session.user.id);
    setBusy(false);
    if (error) return setError(error.message);
    await Promise.all([refreshProfile(), refresh()]);
    router.back();
  }

  return (
    <Screen>
      <Header title="Profile" subtitle={session?.user.email} />
      <Avatar name={name} color={color} size={64} />
      <TextField label="Name" value={name} onChangeText={setName} maxLength={40} />
      <View style={{ gap: space.sm }}>
        <Body muted>Color, used to mark things assigned to you</Body>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {MEMBER_COLORS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityLabel={`Color ${c}`}
              accessibilityState={{ selected: c === color }}
              onPress={() => setColor(c)}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}
            >
              {c === color && <Ionicons name="checkmark" size={18} color="#fff" />}
            </Pressable>
          ))}
        </View>
      </View>
      <Button label="Save" loading={busy} disabled={!name.trim()} onPress={save} />
      <ErrorText>{error}</ErrorText>
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
