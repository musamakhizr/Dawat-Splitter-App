import type { SQLiteDatabase } from 'expo-sqlite';

import type { Expense, Friend } from '../domain/dawat';

export type Dawat = { friends: Friend[]; expenses: Expense[] };

export async function loadDawat(db: SQLiteDatabase): Promise<Dawat> {
  return {
    friends: await db.getAllAsync<Friend>('SELECT id, name FROM friends ORDER BY id'),
    expenses: await db.getAllAsync<Expense>('SELECT id, friend_id AS friendId, amount, purpose FROM expenses ORDER BY id'),
  };
}

/** Returns false when a friend with this name is already in the list. */
export async function addFriend(db: SQLiteDatabase, name: string): Promise<boolean> {
  const { changes } = await db.runAsync('INSERT INTO friends (name) VALUES (?) ON CONFLICT (name) DO NOTHING', name);
  return changes > 0;
}

/** Works only for a friend without expenses. The database refuses the others. */
export async function removeFriend(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM friends WHERE id = ?', id);
}

export async function addExpense(db: SQLiteDatabase, expense: Omit<Expense, 'id'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO expenses (friend_id, amount, purpose) VALUES (?, ?, ?)',
    expense.friendId,
    expense.amount,
    expense.purpose,
  );
}

export async function removeExpense(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
}

/** Starts a new dawat with the same friends. */
export async function removeAllExpenses(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM expenses');
}
