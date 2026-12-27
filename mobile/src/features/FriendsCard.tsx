import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Expense, Friend } from '../domain/dawat';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field } from '../ui/Field';
import { Text } from '../ui/Text';

type Props = {
  friends: Friend[];
  expenses: Expense[];
  problem: string | null;
  onAdd: (name: string) => void;
  onRemove: (id: number) => void;
};

export function FriendsCard({ friends, expenses, problem, onAdd, onRemove }: Props) {
  const [name, setName] = useState('');

  function add() {
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
  }

  return (
    <Card style={{ gap: 10 }}>
      <Text variant="heading">Friends</Text>
      <View style={styles.friends}>
        {friends.map((friend) => {
          const hasPaid = expenses.some((expense) => expense.friendId === friend.id);
          return (
            <View key={friend.id} style={styles.friend}>
              <Text variant="strong">{friend.name}</Text>
              {hasPaid ? null : (
                <Button label="×" kind="link" small style={styles.remove} accessibilityLabel={`Remove friend ${friend.name}`} onPress={() => onRemove(friend.id)} />
              )}
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Field label="Friend name" placeholder="Add a friend" value={name} onChangeText={setName} onSubmitEditing={add} style={{ flex: 1 }} />
        <Button label="Add friend" kind="quiet" small style={{ minHeight: 48 }} onPress={add} />
      </View>
      {problem ? <Text variant="small" accessibilityRole="alert">{problem}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  friends: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  friend: { flexDirection: 'row', alignItems: 'center', minHeight: 40, borderRadius: 20, paddingHorizontal: 14, gap: 8, backgroundColor: colors.soft },
  remove: { minHeight: 36, minWidth: 20 },
});
