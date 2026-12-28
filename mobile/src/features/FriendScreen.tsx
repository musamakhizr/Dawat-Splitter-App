import { useLocalSearchParams, useRouter } from 'expo-router';
import Pencil from 'lucide-react-native/icons/pencil';
import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';
import { View } from 'react-native';

import * as repository from '../data/dawatRepository';
import { friendSummaries, openPayments } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { Button, IconButton } from '../kit/components/Button';
import { Card } from '../kit/components/Card';
import { useToast } from '../kit/components/Feedback';
import { Field } from '../kit/components/Field';
import { Badge, ListRow } from '../kit/components/List';
import { Screen } from '../kit/components/Screen';
import { Sheet } from '../kit/components/Sheet';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Trash } from '../kit/icons';
import { dayTitle } from '../kit/logic/calendar';
import { useTheme } from '../kit/theme/ThemeProvider';
import { useData } from '../store';
import { PaymentRow } from './PaymentRow';

export function FriendScreen() {
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const { data, change } = useData();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState<string | null>(null); // null: the sheet is closed
  const [problem, setProblem] = useState<string | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/friends'));

  const summary = friendSummaries(data.friends, data.dawats).find(({ friend }) => String(friend.id) === id);
  if (!summary) {
    return (
      <Screen title="Friend" onBack={back}>
        <EmptyState icon={Users} title="Not in the list" text="This friend was removed, or the link is old." action={{ label: 'All friends', onPress: back }} />
      </Screen>
    );
  }
  const { friend, dawats, open } = summary;
  const waiting = dawats.flatMap(({ dawat }) => openPayments(dawat).filter(({ from, to }) => from === friend.id || to === friend.id).map((payment) => ({ dawat, payment })));

  function rename() {
    const next = (name ?? '').trim();
    if (!next) return setProblem('Please write a name.');
    if (data.friends.some((other) => other.id !== friend.id && other.name.toLowerCase() === next.toLowerCase())) return setProblem(`${next} is already in the list. Add a last name.`);
    setName(null);
    void change((db) => repository.renameFriend(db, friend.id, next));
  }

  async function remove() {
    back();
    if (await change((db) => repository.removeFriend(db, friend.id))) toast({ text: `${friend.name} is removed.` });
  }

  return (
    <>
      <Screen
        title={friend.name}
        onBack={back}
        actions={
          <>
            <IconButton icon={Pencil} label="Change the name" on="hero" onPress={() => {
              setProblem(null);
              setName(friend.name);
            }} />
            {dawats.length ? null : <IconButton icon={Trash} label="Remove this friend" on="hero" onPress={remove} />}
          </>
        }
        hero={
          <View>
            <Text testID="friend-open" variant="huge" color={colors.onHero} adjustsFontSizeToFit numberOfLines={1}>{formatRupees(Math.abs(open))}</Text>
            <Text color={colors.onHeroMute}>{open > 0 ? 'comes back in all dawats together' : open < 0 ? 'to pay in all dawats together' : 'Nothing is open.'}</Text>
          </View>
        }
      >
        {waiting.length ? (
          <Card title="Open payments">
            {waiting.map(({ dawat, payment }) => (
              <PaymentRow key={`${dawat.id}-${payment.from}-${payment.to}`} dawat={dawat} payment={payment} showDawat />
            ))}
          </Card>
        ) : null}
        {dawats.length ? (
          <Card title="Dawats">
            {dawats.map(({ dawat, person }) => (
              <ListRow
                key={dawat.id}
                title={dawat.name}
                detail={`${dayTitle(dawat.heldOn)}, paid ${formatRupees(person.paid)}`}
                value={formatRupees(person.share)}
                below={<Badge label="share" />}
                accessibilityLabel={`Open ${dawat.name}`}
                onPress={() => router.push(`/dawat/${dawat.id}`)}
              />
            ))}
          </Card>
        ) : (
          <EmptyState icon={Users} title="No dawat yet" text="Choose this friend when you start a dawat." />
        )}
      </Screen>
      <Sheet open={name !== null} title="Change the name" onClose={() => setName(null)} footer={<Button label="Save the name" onPress={rename} />}>
        <Field label="Name" autoCapitalize="words" maxLength={40} value={name ?? ''} onChangeText={setName} error={problem} />
      </Sheet>
    </>
  );
}
