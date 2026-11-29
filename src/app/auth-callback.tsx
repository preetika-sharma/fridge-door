import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';

import { Body, Button, ErrorText } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { space, useTheme } from '@/lib/theme';

/** Landing page for magic-link and OAuth redirects. The session itself is set by AuthProvider / supabase-js. */
export default function AuthCallback() {
  const t = useTheme();
  const router = useRouter();
  const { session, authError } = useAuth();
  const [timedOut, setTimedOut] = useState(false);
  // Web: when sign-in fails, Supabase puts the reason in the redirect URL.
  const [urlError] = useState(() => (Platform.OS === 'web' ? errorFromUrl(window.location.href) : null));

  useEffect(() => {
    if (session) router.replace('/');
  }, [session, router]);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), 10000);
    return () => clearTimeout(id);
  }, []);

  const error = urlError ?? authError;
  const failed = error || timedOut;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg, padding: space.xl, backgroundColor: t.bg }}>
      {failed ? (
        <>
          <ErrorText>{error ?? 'That sign-in link didn’t work. It may have expired.'}</ErrorText>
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

function errorFromUrl(url: string) {
  for (const part of [url.split('?')[1]?.split('#')[0], url.split('#')[1]]) {
    if (!part) continue;
    const params = new URLSearchParams(part);
    const message = params.get('error_description') ?? params.get('error');
    if (message) return message;
  }
  return null;
}
