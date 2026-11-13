import { useRouter } from 'expo-router';

import { Group, Header, Row, Screen, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useHousehold } from '@/lib/household';

type Item = { title: string; subtitle: string; icon: IconName; href: '/todos' | '/grocery' | '/fridge' | '/household' };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const router = useRouter();
  const { profile } = useAuth();
  const { current, members, isAdult } = useHousehold();
  const firstName = profile?.display_name.split(' ')[0];

  const items: Item[] = [
    { title: 'Today', subtitle: 'Tasks due today will show here', icon: 'checkbox-outline', href: '/todos' },
    { title: 'Grocery', subtitle: 'Shared shopping lists', icon: 'cart-outline', href: '/grocery' },
    { title: 'Expiring soon', subtitle: 'Food to use up first', icon: 'time-outline', href: '/fridge' },
    isAdult
      ? { title: 'Approvals', subtitle: 'Requests from kids', icon: 'shield-checkmark-outline', href: '/household' }
      : { title: 'Family', subtitle: `${members.length} people`, icon: 'people-outline', href: '/household' },
  ];

  return (
    <Screen>
      <Header eyebrow={current?.name} title={firstName ? `${greeting()}, ${firstName}` : greeting()} />
      <Group>
        {items.map((item) => (
          <Row key={item.title} title={item.title} subtitle={item.subtitle} icon={item.icon} chevron onPress={() => router.navigate(item.href)} />
        ))}
      </Group>
    </Screen>
  );
}
