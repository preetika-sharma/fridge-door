import { EmptyState, Header, Screen, type IconName } from '@/components/ui';

/** Placeholder for tabs whose features land in a later milestone. */
export function ComingSoon({ title, icon, blurb }: { title: string; icon: IconName; blurb: string }) {
  return (
    <Screen>
      <Header title={title} />
      <EmptyState icon={icon} title="Coming soon" message={blurb} />
    </Screen>
  );
}
