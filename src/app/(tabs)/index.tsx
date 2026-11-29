import { useRouter } from 'expo-router';

import { Group, Header, Row, Screen, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { today } from '@/lib/dates';
import { EMPTY_GROCERY, fetchGrocery } from '@/lib/grocery';
import { useHousehold } from '@/lib/household';
import { useLiveQuery } from '@/lib/live';
import { useTheme, type PaletteColor } from '@/lib/theme';
import { EMPTY_TODOS, fetchTodos } from '@/lib/todos';

type Item = { title: string; subtitle: string; icon: IconName; color: PaletteColor; onPress: () => void };

const GROCERY_TABLES = ['grocery_lists', 'grocery_items'];
const TODO_TABLES = ['todo_lists', 'tasks'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export default function Home() {
  const t = useTheme();
  const router = useRouter();
  const { session, profile } = useAuth();
  const { current, isAdult } = useHousehold();
  const grocery = useLiveQuery(GROCERY_TABLES, fetchGrocery, EMPTY_GROCERY).data;
  const todos = useLiveQuery(TODO_TABLES, fetchTodos, EMPTY_TODOS).data;
  const firstName = profile?.display_name.split(' ')[0];
  const myId = session?.user.id;

  const t0 = today();
  const openTasks = todos.tasks.filter((task) => task.status === 'open');
  const dueToday = openTasks.filter((task) => task.due_on && task.due_on <= t0);
  const mine = openTasks.filter((task) => task.assignee_id === myId);
  const toBuy = grocery.items.filter((i) => i.status === 'open');
  const pending = grocery.items.filter((i) => i.status === 'pending').length + todos.tasks.filter((task) => task.status === 'pending').length;

  const items: Item[] = [
    {
      title: 'Today',
      subtitle: dueToday.length ? `${plural(dueToday.length, 'task')} due or overdue` : 'Nothing due today',
      icon: 'today-outline',
      color: 'green',
      onPress: () => router.navigate('/todos'),
    },
    {
      title: 'My tasks',
      subtitle: mine.length ? plural(mine.length, 'open task') : 'Nothing assigned to you',
      icon: 'person-outline',
      color: 'blue',
      onPress: () => router.navigate('/todos'),
    },
    {
      title: 'Shopping',
      subtitle: toBuy.length ? `${plural(toBuy.length, 'item')} to buy` : 'The list is empty',
      icon: 'cart-outline',
      color: 'orange',
      onPress: () => router.navigate('/shopping'),
    },
  ];
  if (isAdult) {
    items.push({
      title: 'Approvals',
      subtitle: pending ? `${pending} waiting from kids` : 'Nothing waiting',
      icon: 'shield-checkmark-outline',
      color: 'purple',
      onPress: () => router.push('/approvals'),
    });
  }

  return (
    <Screen>
      <Header eyebrow={current?.name} title={firstName ? `${greeting()}, ${firstName}` : greeting()} />
      <Group>
        {items.map((item) => (
          <Row key={item.title} title={item.title} subtitle={item.subtitle} icon={item.icon} iconColor={t.palette[item.color]} chevron onPress={item.onPress} />
        ))}
      </Group>
    </Screen>
  );
}
