import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Expense, Friend } from '../domain/dawat';
import { parseAmount } from '../domain/number';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Text } from '../ui/Text';

type Props = { friends: Friend[]; onAdd: (expense: Omit<Expense, 'id'>) => void };

export function ExpenseForm({ friends, onAdd }: Props) {
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hint, setHint] = useState<string | null>(null);

  // The chosen friend may have been removed, so look again each time.
  const payer = friends.find((friend) => friend.id === chosenId) ?? friends[0];
  if (!payer) return <Text variant="small">Add your friends first.</Text>;

  function add() {
    const rupees = Math.round(parseAmount(amount));
    if (!rupees || !purpose.trim()) {
      setHint('Please write the amount and what it was for.');
      return;
    }
    onAdd({ friendId: payer!.id, amount: rupees, purpose: purpose.trim() });
    setAmount('');
    setPurpose('');
    setHint(null);
  }

  return (
    <View style={{ gap: 8 }}>
      <Text variant="small">Who paid?</Text>
      <View style={styles.payers} accessibilityRole="radiogroup">
        {friends.map((friend) => {
          const chosen = friend.id === payer.id;
          return (
            <Pressable
              key={friend.id}
              accessibilityRole="radio"
              accessibilityLabel={`${friend.name} paid`}
              accessibilityState={{ checked: chosen }}
              onPress={() => setChosenId(friend.id)}
              style={[styles.payer, chosen && { backgroundColor: colors.link }]}
            >
              <Text variant="strong" style={chosen && { color: '#fff' }}>{friend.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Field label="For what" placeholder="For what?" value={purpose} onChangeText={setPurpose} style={{ flex: 1 }} />
        <Field label="Amount in rupees" placeholder="Rs" keyboardType="number-pad" value={amount} onChangeText={setAmount} style={{ width: 96 }} />
      </View>
      {hint ? <Text variant="small" accessibilityRole="alert">{hint}</Text> : null}
      <Button label="Add" onPress={add} />
    </View>
  );
}

const styles = StyleSheet.create({
  payers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  payer: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: colors.soft },
});
