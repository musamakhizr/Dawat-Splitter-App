import type { SQLiteDatabase } from 'expo-sqlite';

import { openPayments, type Cost, type Dawat, type DawatDraft, type DonePayment, type Friend, type Guest } from '../domain/dawat';
import { isOpen, type Payment } from '../domain/settle';
import type { Day } from '../kit/logic/calendar';

export type Data = { friends: Friend[]; dawats: Dawat[]; onlyExamples: boolean };

export async function loadData(db: SQLiteDatabase): Promise<Data> {
  const welcome = await db.getFirstAsync<{ examples: number }>('SELECT examples FROM welcome');
  return {
    friends: await db.getAllAsync<Friend>('SELECT id, name FROM friends ORDER BY name'),
    dawats: await loadDawats(db),
    onlyExamples: welcome?.examples === 1,
  };
}

async function loadDawats(db: SQLiteDatabase): Promise<Dawat[]> {
  const dawats = await db.getAllAsync<Pick<Dawat, 'id' | 'name' | 'heldOn'>>('SELECT id, name, held_on AS heldOn FROM dawats ORDER BY id');
  const guests = await db.getAllAsync<Guest & { dawatId: number }>(
    'SELECT dawat_id AS dawatId, friend_id AS friendId, name, heads FROM guests JOIN friends ON friends.id = friend_id ORDER BY friend_id',
  );
  const costs = await db.getAllAsync<Omit<Cost, 'leftOut'> & { dawatId: number }>('SELECT id, dawat_id AS dawatId, friend_id AS friendId, amount, purpose FROM costs ORDER BY id');
  const leftOut = await db.getAllAsync<{ costId: number; friendId: number }>('SELECT cost_id AS costId, friend_id AS friendId FROM left_out ORDER BY friend_id');
  const payments = await db.getAllAsync<DonePayment & { dawatId: number }>(
    'SELECT id, dawat_id AS dawatId, from_id AS "from", to_id AS "to", amount, paid_on AS paidOn FROM payments ORDER BY id DESC',
  );
  return dawats.map((dawat) => ({
    ...dawat,
    guests: guests.filter(({ dawatId }) => dawatId === dawat.id).map(({ dawatId: _, ...guest }) => guest),
    costs: costs
      .filter(({ dawatId }) => dawatId === dawat.id)
      .map(({ dawatId: _, ...cost }) => ({ ...cost, leftOut: leftOut.filter(({ costId }) => costId === cost.id).map(({ friendId }) => friendId) })),
    payments: payments.filter(({ dawatId }) => dawatId === dawat.id).map(({ dawatId: _, ...payment }) => payment),
  }));
}

/** Saves a new dawat, or changes the one with this id. New names become friends. Gives the id. */
export async function saveDawat(db: SQLiteDatabase, draft: DawatDraft, id?: number): Promise<number> {
  let dawatId = id ?? 0;
  await db.withTransactionAsync(async () => {
    if (id === undefined) dawatId = (await db.runAsync('INSERT INTO dawats (name, held_on) VALUES (?, ?)', draft.name, draft.heldOn)).lastInsertRowId;
    else await db.runAsync('UPDATE dawats SET name = ?, held_on = ? WHERE id = ?', draft.name, draft.heldOn, id);

    const staying: number[] = [];
    for (const { name, heads } of draft.guests) {
      await db.runAsync('INSERT INTO friends (name) VALUES (?) ON CONFLICT (name) DO NOTHING', name);
      const friend = await db.getFirstAsync<{ id: number }>('SELECT id FROM friends WHERE name = ?', name);
      staying.push(friend!.id);
      await db.runAsync('INSERT INTO guests (dawat_id, friend_id, heads) VALUES (?, ?, ?) ON CONFLICT (dawat_id, friend_id) DO UPDATE SET heads = excluded.heads', dawatId, friend!.id, heads);
    }
    // The database refuses to let somebody go who has paid.
    const gone = `friend_id NOT IN (${staying.map(() => '?').join(', ')})`;
    await db.runAsync(`DELETE FROM left_out WHERE cost_id IN (SELECT id FROM costs WHERE dawat_id = ?) AND ${gone}`, dawatId, ...staying);
    await db.runAsync(`DELETE FROM guests WHERE dawat_id = ? AND ${gone}`, dawatId, ...staying);
  });
  return dawatId;
}

/** Its costs and payments go with it. The friends stay. */
export async function removeDawat(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM dawats WHERE id = ?', id);
}

/** Saves a new cost, or changes the one with this id. */
export async function saveCost(db: SQLiteDatabase, dawatId: number, cost: Omit<Cost, 'id'>, id?: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    let costId = id;
    if (costId === undefined) {
      costId = (await db.runAsync('INSERT INTO costs (dawat_id, friend_id, amount, purpose) VALUES (?, ?, ?, ?)', dawatId, cost.friendId, cost.amount, cost.purpose)).lastInsertRowId;
    } else {
      await db.runAsync('UPDATE costs SET friend_id = ?, amount = ?, purpose = ? WHERE id = ?', cost.friendId, cost.amount, cost.purpose, costId);
      await db.runAsync('DELETE FROM left_out WHERE cost_id = ?', costId);
    }
    for (const friendId of cost.leftOut) await db.runAsync('INSERT INTO left_out (cost_id, friend_id) VALUES (?, ?)', costId, friendId);
  });
}

export async function removeCost(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM costs WHERE id = ?', id);
}

/** Writes down that money has changed hands. A second fast tap finds nothing open and does nothing. */
export async function pay(db: SQLiteDatabase, dawatId: number, payment: Payment, paidOn: Day): Promise<void> {
  const dawat = (await loadDawats(db)).find(({ id }) => id === dawatId);
  if (!dawat || !isOpen(payment, openPayments(dawat))) return;
  await db.runAsync('INSERT INTO payments (dawat_id, from_id, to_id, amount, paid_on) VALUES (?, ?, ?, ?, ?)', dawatId, payment.from, payment.to, payment.amount, paidOn);
}

export async function removePayment(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM payments WHERE id = ?', id);
}

export async function restorePayment(db: SQLiteDatabase, dawatId: number, payment: DonePayment): Promise<void> {
  await db.runAsync('INSERT INTO payments (dawat_id, from_id, to_id, amount, paid_on) VALUES (?, ?, ?, ?, ?)', dawatId, payment.from, payment.to, payment.amount, payment.paidOn);
}

/** Works only for a name nobody else has. */
export async function renameFriend(db: SQLiteDatabase, id: number, name: string): Promise<void> {
  await db.runAsync('UPDATE friends SET name = ? WHERE id = ?', name, id);
}

/** Works only for a friend who is in no dawat. The database refuses the others. */
export async function removeFriend(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM friends WHERE id = ?', id);
}
