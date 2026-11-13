import { useState } from 'react';

import { CreateHouseholdForm, JoinHouseholdForm } from '@/components/household-forms';
import { Button, Header, Screen, SegmentedControl } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function Onboarding() {
  const { profile, signOut } = useAuth();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const firstName = profile?.display_name.split(' ')[0];

  return (
    <Screen center>
      <Header
        eyebrow={firstName ? `Welcome, ${firstName}` : 'Welcome'}
        title="Set up your household"
        subtitle="Create one for your family, or join one you've been invited to."
      />
      <SegmentedControl
        options={[
          { value: 'create', label: 'Create' },
          { value: 'join', label: 'Join' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'create' ? <CreateHouseholdForm /> : <JoinHouseholdForm />}
      <Button label="Sign out" variant="ghost" onPress={signOut} />
    </Screen>
  );
}
