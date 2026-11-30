import type { Session } from '@supabase/supabase-js';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import type { ComponentType } from 'react';

import { Group, Row, Screen, Title } from '@/components/ui';
import { AuthContext } from '@/lib/auth';
import { addDays, today } from '@/lib/dates';
import type { FridgeData } from '@/lib/fridge';
import type { GroceryData } from '@/lib/grocery';
import { HouseholdContext } from '@/lib/household';
import { LiveQueryOverride } from '@/lib/live';
import type { TodoData } from '@/lib/todos';
import type { Member, MyHousehold, Profile } from '@/lib/types';
import Fridge from './(tabs)/fridge';
import Shopping from './(tabs)/shopping';
import HouseholdScreen from './(tabs)/household';
import Home from './(tabs)/index';
import Todos from './(tabs)/todos';
import Approvals from './approvals';
import StockUp from './stock-up';
import Invite from './invite';
import ManageLists from './lists';
import Onboarding from './onboarding';
import ProfileScreen from './profile';
import SignIn from './sign-in';

/** Dev-only gallery: renders screens with sample data, no sign-in needed. Open /dev in the web build. */
const SCREENS: Record<string, ComponentType> = {
  'sign-in': SignIn,
  onboarding: Onboarding,
  home: Home,
  shopping: Shopping,
  'shopping (as kid)': Shopping,
  todos: Todos,
  'todos (as kid)': Todos,
  fridge: Fridge,
  'fridge (as kid)': Fridge,
  'stock-up': StockUp,
  approvals: Approvals,
  lists: ManageLists,
  household: HouseholdScreen,
  invite: Invite,
  profile: ProfileScreen,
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

const at = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const groceryItem = (id: string, name: string, category: string, extra: Partial<GroceryData['items'][number]> = {}) => ({
  id, list_id: 'g1', name, category, quantity: '', note: '', status: 'open' as const, created_by: 'u1', created_at: at(100 - Number(id)), done_at: null, ...extra,
});
const grocery: GroceryData = {
  lists: [
    { id: 'g1', name: 'Groceries', sort_order: 0 },
    { id: 'g2', name: 'Costco', sort_order: 1 },
  ],
  items: [
    groceryItem('1', 'Bananas', 'Produce'),
    groceryItem('2', 'Spinach', 'Produce', { quantity: '2 bags' }),
    groceryItem('3', 'Milk', 'Dairy & Eggs', { quantity: '1 gal', note: '2%' }),
    groceryItem('4', 'Eggs', 'Dairy & Eggs', { quantity: '18' }),
    groceryItem('5', 'Basmati rice', 'Pantry'),
    groceryItem('6', 'Cereal', 'Pantry', { status: 'pending', created_by: 'u3' }),
    groceryItem('7', 'Sourdough bread', 'Bakery', { status: 'done', done_at: at(5) }),
    groceryItem('8', 'Paper towels', 'Household', { status: 'done', done_at: at(3) }),
  ],
  catalog: [],
};
const task = (id: string, title: string, extra: Partial<TodoData['tasks'][number]> = {}) => ({
  id, list_id: 't1', title, notes: '', assignee_id: null, due_on: null, recurrence: null, priority: null, assignee_seen: true, status: 'open' as const,
  created_by: 'u1', created_at: at(100 - Number(id)), done_at: null, ...extra,
});
const todos: TodoData = {
  lists: [
    { id: 't1', name: 'Household', sort_order: 0 },
    { id: 't2', name: 'Weekend', sort_order: 1 },
  ],
  tasks: [
    task('1', 'Take out recycling', { assignee_id: 'u3', due_on: today(), recurrence: 'weekly' }),
    task('2', 'Pay water bill', { assignee_id: 'u1', due_on: addDays(today(), -1), priority: 'urgent', assignee_seen: false, created_by: 'u2' }),
    task('3', 'Book dentist', { assignee_id: 'u2', due_on: addDays(today(), 3), priority: 'medium' }),
    task('7', 'Call the plumber', { assignee_id: 'u1', priority: 'high', assignee_seen: false, created_by: 'u2' }),
    task('4', 'Fix the leaky tap'),
    task('5', 'Get slime kit', { status: 'pending', created_by: 'u3' }),
    task('6', 'Water plants', { status: 'done', assignee_id: 'u3', done_at: at(30) }),
  ],
};
const fridgeItem = (id: string, name: string, category: string, daysLeft: number | null, extra: Partial<FridgeData['items'][number]> = {}) => ({
  id, name, category, quantity: '', expires_on: daysLeft === null ? null : addDays(today(), daysLeft), status: 'active' as const,
  added_by: 'u1', added_at: at(1000), finished_by: null, finished_at: null, ...extra,
});
const fridge: FridgeData = {
  items: [
    fridgeItem('f1', 'Spinach', 'Produce', -1),
    fridgeItem('f2', 'Milk', 'Dairy & Eggs', 1, { quantity: 'half' }),
    fridgeItem('f3', 'Chicken thighs', 'Meat & Seafood', 2),
    fridgeItem('f4', 'Greek yogurt', 'Dairy & Eggs', 9),
    fridgeItem('f5', 'Eggs', 'Dairy & Eggs', 18, { quantity: '8 left' }),
    fridgeItem('f6', 'Mango chutney', 'Pantry', null),
  ],
  recent: [fridgeItem('f7', 'Strawberries', 'Produce', 1, { status: 'used', finished_by: 'u3', finished_at: at(90) })],
};
const SAMPLE_DATA: Record<string, unknown> = {
  fridge_items: fridge,
  'grocery_lists,grocery_items': grocery,
  'todo_lists,tasks': todos,
  grocery_lists: { lists: grocery.lists },
  todo_lists: { lists: todos.lists },
  'grocery_items,tasks': [
    { kind: 'grocery', id: '6', title: 'Cereal', listName: 'Groceries', createdBy: 'u3', createdAt: at(20) },
    { kind: 'task', id: '5', title: 'Get slime kit', listName: 'Household', createdBy: 'u3', createdAt: at(10) },
  ],
};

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
  const asKid = screen?.endsWith('(as kid)') ?? false;
  const viewer = asKid ? members[2].profile : me;
  return (
    <AuthContext.Provider
      value={{
        session: signedOut ? null : ({ user: { id: viewer.id, email: 'priya@example.com' } } as Session),
        profile: signedOut ? null : viewer,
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
          role: asKid ? 'kid' : 'admin',
          isAdult: !asKid,
          isAdmin: !asKid,
          select: noop,
          refresh: noop,
        }}
      >
        <LiveQueryOverride.Provider value={SAMPLE_DATA}>
          <Selected />
        </LiveQueryOverride.Provider>
      </HouseholdContext.Provider>
    </AuthContext.Provider>
  );
}
