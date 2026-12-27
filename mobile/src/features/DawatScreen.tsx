import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import * as repository from '../data/dawatRepository';
import { useWriteQueue } from '../data/useWriteQueue';
import { resultMessage, settle, totalSpent } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { colors, radius } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmButton } from '../ui/ConfirmButton';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import { openWhatsApp } from '../whatsapp';
import { ExpenseForm } from './ExpenseForm';
import { FriendsCard } from './FriendsCard';

export function DawatScreen() {
  const db = useSQLiteContext();
  const { enqueue, problem } = useWriteQueue();
  const [dawat, setDawat] = useState<repository.Dawat | null>(null);
  const [friendProblem, setFriendProblem] = useState<string | null>(null);
  const [messageProblem, setMessageProblem] = useState<string | null>(null);

  /** Does the work, then shows what the database holds now. */
  function change(work: () => Promise<void>) {
    enqueue(async () => {
      await work();
      setDawat(await repository.loadDawat(db));
    });
  }

  useEffect(() => {
    enqueue(async () => setDawat(await repository.loadDawat(db)));
  }, [db, enqueue]);

  if (!dawat) return <Screen problem={problem}>{null}</Screen>;

  const { friends, expenses } = dawat;
  const total = totalSpent(expenses);
  const payments = settle(friends, expenses);
  const nameOf = (id: number) => friends.find((friend) => friend.id === id)?.name;

  function shareResult() {
    setMessageProblem(null);
    openWhatsApp(resultMessage(friends, expenses)).catch(() => setMessageProblem('WhatsApp could not be opened.'));
  }

  return (
    <Screen problem={problem ?? messageProblem}>
      <Text variant="title" accessibilityRole="header" style={{ color: colors.onBackground }}>Dawat splitter</Text>
      <View style={styles.summary}>
        <View style={{ flexShrink: 1 }}>
          <Text variant="small" style={styles.light}>Total spent</Text>
          <Text testID="total" variant="huge" adjustsFontSizeToFit numberOfLines={1} style={{ color: colors.onBackground }}>
            {formatRupees(total)}
          </Text>
        </View>
        {friends.length > 0 ? (
          <Text testID="each" variant="small" style={[styles.light, { textAlign: 'right' }]}>
            {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
            {'\n'}
            {formatRupees(total / friends.length)} each
          </Text>
        ) : null}
      </View>

      <Card style={{ gap: 8 }}>
        <Text variant="heading">Who pays whom</Text>
        {payments.length === 0 ? <Text style={styles.payment}>Everyone is even.</Text> : null}
        {payments.map((payment) => (
          <View key={`${payment.from}-${payment.to}`} testID="payment" style={[styles.payment, styles.row]}>
            <Text style={{ flex: 1 }}>
              <Text variant="strong">{nameOf(payment.from)}</Text> pays <Text variant="strong">{nameOf(payment.to)}</Text>
            </Text>
            <Text variant="strong">{formatRupees(payment.amount)}</Text>
          </View>
        ))}
        {payments.length > 0 ? <Button label="Send the result" kind="quiet" onPress={shareResult} /> : null}
      </Card>

      <Card style={{ gap: 10 }}>
        <Text variant="heading">Who paid what</Text>
        {expenses.map((expense) => (
          <View key={expense.id} style={[styles.row, styles.expense]}>
            <View style={{ flex: 1 }}>
              <Text variant="strong">{nameOf(expense.friendId)}</Text>
              <Text variant="small">{expense.purpose}</Text>
            </View>
            <Text variant="strong">{formatRupees(expense.amount)}</Text>
            <Button
              label="×"
              kind="link"
              small
              style={{ width: 28 }}
              accessibilityLabel={`Remove ${expense.purpose}`}
              onPress={() => change(() => repository.removeExpense(db, expense.id))}
            />
          </View>
        ))}
        <ExpenseForm friends={friends} onAdd={(expense) => change(() => repository.addExpense(db, expense))} />
      </Card>

      <FriendsCard
        friends={friends}
        expenses={expenses}
        problem={friendProblem}
        onAdd={(name) =>
          change(async () => {
            const added = await repository.addFriend(db, name);
            setFriendProblem(added ? null : `${name} is already in the list. Add a last name.`);
          })
        }
        onRemove={(id) => change(() => repository.removeFriend(db, id))}
      />

      {expenses.length > 0 ? (
        <ConfirmButton
          label="Start a new dawat"
          confirmLabel="Tap again to delete all costs"
          onConfirm={() => change(() => repository.removeAllExpenses(db))}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
  light: { color: colors.muteOnBackground },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  payment: { backgroundColor: '#ffe9d2', borderRadius: radius.control, paddingVertical: 12, paddingHorizontal: 14 },
  expense: { paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#ece5ff' },
});
