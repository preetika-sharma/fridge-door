import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

import { JoinHouseholdForm } from '@/components/household-forms';
import { Body, Button, Header, Loading, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { normalizeCode, PENDING_INVITE_KEY } from '@/lib/invites';
import { supabase } from '@/lib/supabase';
import { ROLE_LABEL, type Role } from '@/lib/types';

type Preview = { household_name: string; role: Role };

export default function JoinByLink() {
  const router = useRouter();
  const { session } = useAuth();
  const code = normalizeCode(String(useLocalSearchParams<{ code: string }>().code ?? ''));
  const [preview, setPreview] = useState<Preview | null | undefined>(undefined);

  // Signed out: remember the code, sign in, and come back here afterwards.
  useEffect(() => {
    if (session) return;
    AsyncStorage.setItem(PENDING_INVITE_KEY, code).then(() => router.replace('/sign-in'));
  }, [session, code, router]);

  useEffect(() => {
    if (!session) return;
    supabase.rpc('preview_invite', { p_code: code }).then(({ data }) => setPreview((data as Preview[] | null)?.[0] ?? null));
  }, [session, code]);

  if (!session || preview === undefined) return <Loading />;

  return (
    <Screen center>
      {preview ? (
        <>
          <Header
            eyebrow="You're invited"
            title={`Join ${preview.household_name}`}
            subtitle={`You'll join as ${ROLE_LABEL[preview.role].toLowerCase()}.`}
          />
          <JoinHouseholdForm initialCode={code} onDone={() => router.replace('/')} />
        </>
      ) : (
        <>
          <Header title="Invite not found" />
          <Body muted>This code is invalid, already used, or expired. Ask for a new one.</Body>
        </>
      )}
      <Button label="Not now" variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}
