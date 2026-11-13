import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Body, Button, ErrorText } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { space, useTheme } from '@/lib/theme';

/** Landing page for magic-link and OAuth redirects. The session itself is set by AuthProvider / supabase-js. */
export default function AuthCallback() {
  const t = useTheme();
  const router = useRouter();
  const { session, authError } = useAuth();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (session) router.replace('/');
  }, [session, router]);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), 10000);
    return () => clearTimeout(id);
  }, []);

  const failed = authError || timedOut;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl, backgroundColor: t.bg }}>
      {failed ? (
        <>
          <ErrorText>{authError ?? 'That sign-in link didn’t work. It may have expired.'}</ErrorText>
          <Button label="Back to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <>
          <ActivityIndicator color={t.primary} />
          <Body muted>Signing you in…</Body>
        </>
      )}
    </View>
  );
}
