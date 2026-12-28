import { openPayments, stateOf, type Dawat } from '../domain/dawat';
import { Badge } from '../kit/components/List';

export function StateBadge({ dawat }: { dawat: Dawat }) {
  const state = stateOf(dawat);
  if (state === 'new') return <Badge testID="state" label="No costs yet" />;
  if (state === 'even') return <Badge testID="state" tone="good" label="All even" />;
  const open = openPayments(dawat).length;
  return <Badge testID="state" tone="warn" label={`${open} ${open === 1 ? 'payment' : 'payments'} open`} />;
}
