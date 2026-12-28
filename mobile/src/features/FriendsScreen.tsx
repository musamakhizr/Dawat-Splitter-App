import { useRouter } from 'expo-router';
import Users from 'lucide-react-native/icons/users';

import { friendSummaries } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { Card } from '../kit/components/Card';
import { Avatar, Badge, ListRow } from '../kit/components/List';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { useData } from '../store';

export function FriendsScreen() {
  const router = useRouter();
  const { data } = useData();
  return (
    <Screen title="Friends" subtitle={data.friends.length ? 'What is open in all dawats together' : undefined}>
      {data.friends.length ? (
        <Card>
          {friendSummaries(data.friends, data.dawats).map(({ friend, dawats, open }) => (
            <ListRow
              key={friend.id}
              testID={`friend-${friend.name}`}
              leading={<Avatar name={friend.name} />}
              title={friend.name}
              detail={dawats.length ? `${dawats.length} ${dawats.length === 1 ? 'dawat' : 'dawats'}` : 'No dawat yet'}
              value={open ? formatRupees(Math.abs(open)) : undefined}
              below={<Badge tone={open > 0 ? 'good' : open < 0 ? 'warn' : 'neutral'} label={open > 0 ? 'gets back' : open < 0 ? 'has to pay' : 'even'} />}
              arrow
              accessibilityLabel={`Open ${friend.name}`}
              onPress={() => router.push(`/friend/${friend.id}`)}
            />
          ))}
        </Card>
      ) : (
        <EmptyState icon={Users} title="No friends yet" text="Friends appear here when you add them to a dawat." action={{ label: 'All dawats', onPress: () => router.navigate('/') }} />
      )}
    </Screen>
  );
}
