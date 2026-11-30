import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { HouseholdProvider, useHousehold } from '@/lib/household';
import { PENDING_INVITE_KEY } from '@/lib/invites';
import { useTheme } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <HouseholdProvider>
          <RootNavigator />
        </HouseholdProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const t = useTheme();
  const router = useRouter();
  const { session, loading: authLoading } = useAuth();
  const { households, loading: householdsLoading } = useHousehold();
  const signedIn = Boolean(session);
  const ready = !authLoading && (!signedIn || !householdsLoading);
  const hasHousehold = households.length > 0;

  // An invite link opened while signed out is resumed after sign-in.
  useEffect(() => {
    if (!ready || !signedIn) return;
    AsyncStorage.getItem(PENDING_INVITE_KEY).then((code) => {
      if (!code) return;
      AsyncStorage.removeItem(PENDING_INVITE_KEY);
      router.push({ pathname: '/join/[code]', params: { code } });
    });
  }, [ready, signedIn, router]);

  if (!ready) return <Loading />;

  return (
    <>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      {/* Explicit redirects: without them a failed guard falls back to the first open route alphabetically. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Protected guard={signedIn && hasHousehold} redirectTo={signedIn ? '/onboarding' : '/sign-in'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="invite" options={{ presentation: 'modal' }} />
          <Stack.Screen name="profile" options={{ presentation: 'modal' }} />
          <Stack.Screen name="new-household" options={{ presentation: 'modal' }} />
          <Stack.Screen name="item/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="task/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="lists" options={{ presentation: 'modal' }} />
          <Stack.Screen name="approvals" options={{ presentation: 'modal' }} />
          <Stack.Screen name="fridge-item/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="stock-up" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !hasHousehold} redirectTo={signedIn ? '/' : '/sign-in'}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Screen name="join/[code]" />
        <Stack.Screen name="auth-callback" />
        {__DEV__ && <Stack.Screen name="dev" />}
      </Stack>
    </>
  );
}
