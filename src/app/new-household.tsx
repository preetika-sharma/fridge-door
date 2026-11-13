import { useRouter } from 'expo-router';
import { useState } from 'react';

import { CreateHouseholdForm, JoinHouseholdForm } from '@/components/household-forms';
import { Button, Header, Screen, SegmentedControl } from '@/components/ui';

export default function NewHousehold() {
  const router = useRouter();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const done = () => router.dismissTo('/household');

  return (
    <Screen>
      <Header title="Add a household" />
      <SegmentedControl
        options={[
          { value: 'create', label: 'Create' },
          { value: 'join', label: 'Join' },
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'create' ? <CreateHouseholdForm onDone={done} /> : <JoinHouseholdForm onDone={done} />}
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
