import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Body, Button, Divider, ErrorText, Screen, TextField, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { sendMagicLink, signInWithGoogle } from '@/lib/auth-actions';
import { isSupabaseConfigured } from '@/lib/supabase';
import { radius, space, useTheme } from '@/lib/theme';

export default function SignIn() {
  const t = useTheme();
  const { authError } = useAuth();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<'google' | 'email' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: 'google' | 'email', fn: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const emailValid = /^\S+@\S+\.\S+$/.test(email.trim());
  const submitEmail = () =>
    run('email', async () => {
      await sendMagicLink(email);
      setSentTo(email.trim());
    });

  return (
    <Screen center>
      <View style={{ gap: space.lg, marginBottom: space.lg }}>
        <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="snow-outline" size={22} color={t.primaryText} />
        </View>
        <View style={{ gap: space.xs }}>
          <Title>Fridge Door</Title>
          <Body muted>To-dos, shopping lists and the fridge, shared with your family.</Body>
        </View>
      </View>

      {!isSupabaseConfigured && (
        <Body muted style={{ color: t.warning }}>
          Supabase isn’t configured. Copy .env.example to .env, add your project URL and key, then restart.
        </Body>
      )}

      {sentTo ? (
        <View style={{ gap: space.lg }}>
          <Body>
            Check your inbox. We sent a sign-in link to <Text style={{ fontWeight: '600' }}>{sentTo}</Text>.
          </Body>
          <Button label="Use a different email" variant="secondary" onPress={() => setSentTo(null)} />
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <Button
            label="Continue with Google"
            variant="secondary"
            icon="logo-google"
            loading={busy === 'google'}
            disabled={busy !== null}
            onPress={() => run('google', signInWithGoogle)}
          />
          <View style={{ marginVertical: space.sm }}>
            <Divider label="or" />
          </View>
          <TextField
            placeholder="Email address"
            accessibilityLabel="Email address"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onSubmitEditing={() => emailValid && submitEmail()}
          />
          <Button label="Continue with email" loading={busy === 'email'} disabled={!emailValid || busy !== null} onPress={submitEmail} />
        </View>
      )}
      <ErrorText>{error ?? authError}</ErrorText>
    </Screen>
  );
}
