import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';

import type { IconName } from '@/components/ui';
import { useTheme } from '@/lib/theme';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'todos', title: 'To-dos', icon: 'checkbox-outline', iconActive: 'checkbox' },
  { name: 'grocery', title: 'Grocery', icon: 'cart-outline', iconActive: 'cart' },
  { name: 'fridge', title: 'Fridge', icon: 'snow-outline', iconActive: 'snow' },
  { name: 'household', title: 'Household', icon: 'people-outline', iconActive: 'people' },
];

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.primary,
        tabBarInactiveTintColor: t.textSubtle,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.border, borderTopWidth: StyleSheet.hairlineWidth, elevation: 0 },
        sceneStyle: { backgroundColor: t.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? tab.iconActive : tab.icon} color={color as string} size={22} />,
          }}
        />
      ))}
    </Tabs>
  );
}
