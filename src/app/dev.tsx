import type { Session } from '@supabase/supabase-js';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import type { ComponentType } from 'react';

import { Group, Row, Screen, Title } from '@/components/ui';
import { AuthContext } from '@/lib/auth';
import { HouseholdContext } from '@/lib/household';
import type { Member, MyHousehold, Profile } from '@/lib/types';
import Fridge from './(tabs)/fridge';
import HouseholdScreen from './(tabs)/household';
import Home from './(tabs)/index';
import Invite from './invite';
import Onboarding from './onboarding';
import ProfileScreen from './profile';
import SignIn from './sign-in';

/** Dev-only gallery: renders screens with sample data, no sign-in needed. Open /dev in the web build. */
const SCREENS: Record<string, ComponentType> = {
  'sign-in': SignIn,
  onboarding: Onboarding,
  home: Home,
  household: HouseholdScreen,
  invite: Invite,
  profile: ProfileScreen,
  'coming-soon': Fridge,
};

const me: Profile = { id: 'u1', display_name: 'Priya Sharma', avatar_url: null, color: '#5B8DEF' };
const members: Member[] = [
  { role: 'admin', joined_at: '', profile: me },
  { role: 'adult', joined_at: '', profile: { id: 'u2', display_name: 'Arjun Sharma', avatar_url: null, color: '#27AE60' } },
  { role: 'kid', joined_at: '', profile: { id: 'u3', display_name: 'Maya', avatar_url: null, color: '#E86FB0' } },
];
const households: MyHousehold[] = [
  { id: 'h1', name: 'Sharma Home', emoji: '🏠', color: '#FFD966', role: 'admin' },
  { id: 'h2', name: 'Grandma’s', emoji: '🏡', color: '#FFD966', role: 'adult' },
];
const noop = async () => {};

export default function DevPreview() {
  const router = useRouter();
  const { screen } = useLocalSearchParams<{ screen?: string }>();
  if (!__DEV__) return <Redirect href="/" />;

  const Selected = screen ? SCREENS[screen] : undefined;
  if (!Selected) {
    return (
      <Screen>
        <Title>Screen preview</Title>
        <Group>
          {Object.keys(SCREENS).map((name) => (
            <Row key={name} title={name} chevron onPress={() => router.push({ pathname: '/dev', params: { screen: name } })} />
          ))}
        </Group>
      </Screen>
    );
  }

  const signedOut = screen === 'sign-in';
  return (
    <AuthContext.Provider
      value={{
        session: signedOut ? null : ({ user: { id: me.id, email: 'priya@example.com' } } as Session),
        profile: signedOut ? null : me,
        loading: false,
        authError: null,
        refreshProfile: noop,
        signOut: noop,
      }}
    >
      <HouseholdContext.Provider
        value={{
          households: screen === 'onboarding' ? [] : households,
          current: households[0],
          members,
          loading: false,
          role: 'admin',
          isAdult: true,
          isAdmin: true,
          select: noop,
          refresh: noop,
        }}
      >
        <Selected />
      </HouseholdContext.Provider>
    </AuthContext.Provider>
  );
}
