import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useLiveQuery } from '@/lib/live';
import { useTheme } from '@/lib/theme';
import { EMPTY_TODOS, fetchTodos, isNewFor } from '@/lib/todos';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'todos', title: 'To-dos', icon: 'checkbox-outline', iconActive: 'checkbox' },
  { name: 'shopping', title: 'Shopping', icon: 'cart-outline', iconActive: 'cart' },
  { name: 'fridge', title: 'Fridge', icon: 'snow-outline', iconActive: 'snow' },
  { name: 'household', title: 'Household', icon: 'people-outline', iconActive: 'people' },
];

// The library's default (49pt, no padding when the browser reports no home-indicator inset, as Chrome on
// iPhone does) clips the labels on the web, so the bar gets explicit room plus the inset when there is one.
const BAR_CONTENT_HEIGHT = 52;
const BAR_PADDING = 6;
const TODO_TABLES = ['todo_lists', 'tasks'];

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { data: todos } = useLiveQuery(TODO_TABLES, fetchTodos, EMPTY_TODOS);
  // "New for you": open tasks someone else gave me that I haven't opened yet (updates live).
  const newForMe = todos.tasks.filter((task) => isNewFor(task, session?.user.id)).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSubtle,
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
        tabBarBadgeStyle: { backgroundColor: t.danger, color: '#fff', fontSize: 11, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: t.bg,
          borderTopColor: t.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
          height: BAR_CONTENT_HEIGHT + BAR_PADDING * 2 + insets.bottom,
          paddingTop: BAR_PADDING,
          paddingBottom: BAR_PADDING + insets.bottom,
        },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarBadge: tab.name === 'todos' && newForMe > 0 ? newForMe : undefined,
            tabBarAccessibilityLabel: tab.name === 'todos' && newForMe > 0 ? `${tab.title}, ${newForMe} new` : undefined,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? tab.iconActive : tab.icon} color={color as string} size={22} />,
          }}
        />
      ))}
    </Tabs>
  );
}
