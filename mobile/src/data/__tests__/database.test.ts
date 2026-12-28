import type { SQLiteDatabase } from 'expo-sqlite';

import { openPayments, stateOf } from '../../domain/dawat';
import { clearTables } from '../../kit/data/database';
import { MIGRATIONS, prepareDatabase, TABLES } from '../database';
import { loadData, pay, removeDawat, removeFriend, saveCost, saveDawat } from '../dawatRepository';

type Value = string | number | null;
type Statement = { run: (...values: Value[]) => { changes: number; lastInsertRowid: number | bigint }; get: (...values: Value[]) => unknown; all: (...values: Value[]) => unknown[] };
type Database = { exec: (sql: string) => void; prepare: (sql: string) => Statement };

const { DatabaseSync } = jest.requireActual<{ DatabaseSync: new (path: string) => Database }>('node:sqlite');

/** A real SQLite database in memory, with the few functions the app uses. */
function openDatabase(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...values: Value[]) => {
      const { changes, lastInsertRowid } = db.prepare(sql).run(...values);
      return { changes, lastInsertRowId: Number(lastInsertRowid) };
    },
    getFirstAsync: async (sql: string, ...values: Value[]) => db.prepare(sql).get(...values) ?? null,
    getAllAsync: async (sql: string, ...values: Value[]) => db.prepare(sql).all(...values),
    withTransactionAsync: async (work: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await work();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as SQLiteDatabase;
}

const guests = (...names: string[]) => names.map((name) => ({ name, heads: 1 }));

async function openEmpty(): Promise<SQLiteDatabase> {
  const db = openDatabase();
  await prepareDatabase(db);
  await clearTables(db, TABLES);
  return db;
}

test('the examples: one dawat is open, the others are even', async () => {
  const db = openDatabase();
  await prepareDatabase(db);
  const { dawats, onlyExamples } = await loadData(db);
  expect(dawats.map(stateOf)).toEqual(['open', 'even', 'even']);
  expect(openPayments(dawats[0]!)).toEqual([
    { from: 4, to: 1, amount: 4000 },
    { from: 2, to: 1, amount: 1600 },
  ]);
  expect(onlyExamples).toBe(true);
});

test('the one dawat of version 1 becomes the first of many, and no example is added', async () => {
  const db = openDatabase();
  await db.execAsync(`${MIGRATIONS[0]}; PRAGMA user_version = 1`);
  await db.execAsync(`DELETE FROM expenses; INSERT INTO friends (id, name) VALUES (7, 'Zara'); INSERT INTO expenses VALUES (9, 7, 500, 'Cake')`);
  await prepareDatabase(db);
  await prepareDatabase(db); // the next start changes nothing
  const { dawats, onlyExamples } = await loadData(db);
  expect(dawats).toHaveLength(1);
  expect(dawats[0]).toMatchObject({ name: 'My dawat', costs: [{ id: 9, friendId: 7, amount: 500, purpose: 'Cake', leftOut: [] }], payments: [] });
  expect(dawats[0]!.guests.map(({ name }) => name)).toEqual(['Ali', 'Sara', 'Omar', 'Hina', 'Zara']);
  expect(onlyExamples).toBe(false);
});

test('a name is one friend, whatever the capitals, and a guest who has paid cannot leave', async () => {
  const db = await openEmpty();
  const id = await saveDawat(db, { name: 'Eid', heldOn: '2027-01-04', guests: guests('Ali', 'Sara', 'Omar') });
  await saveDawat(db, { name: 'Lunch', heldOn: '2027-01-05', guests: guests('ali', 'Zara') });
  const { friends } = await loadData(db);
  expect(friends.map(({ name }) => name)).toEqual(['Ali', 'Omar', 'Sara', 'Zara']);
  const ali = friends[0]!.id;
  const omar = friends[1]!.id;
  await saveCost(db, id, { friendId: ali, amount: 900, purpose: 'Biryani', leftOut: [omar] });
  await expect(saveDawat(db, { name: 'Changed', heldOn: '2027-01-04', guests: guests('Sara', 'Omar') }, id)).rejects.toThrow();
  await expect(removeFriend(db, omar)).rejects.toThrow();
  expect((await loadData(db)).dawats[0]!.name).toBe('Eid'); // nothing was changed halfway

  await saveDawat(db, { name: 'Eid', heldOn: '2027-01-04', guests: guests('Ali', 'Sara') }, id);
  expect((await loadData(db)).dawats[0]!.costs[0]!.leftOut).toEqual([]);
});

test('a fast double tap on "Paid" counts once, and a dawat takes everything with it', async () => {
  const db = await openEmpty();
  const id = await saveDawat(db, { name: 'Eid', heldOn: '2027-01-04', guests: guests('Ali', 'Sara') });
  const ali = (await loadData(db)).friends[0]!.id;
  await saveCost(db, id, { friendId: ali, amount: 1000, purpose: 'Biryani', leftOut: [] });
  const [payment] = openPayments((await loadData(db)).dawats[0]!);
  await pay(db, id, payment!, '2027-01-05');
  await pay(db, id, payment!, '2027-01-05');
  expect((await loadData(db)).dawats[0]!.payments).toHaveLength(1);
  await removeDawat(db, id);
  expect(await loadData(db)).toMatchObject({ dawats: [], friends: [{ name: 'Ali' }, { name: 'Sara' }] });
  expect(await db.getAllAsync('SELECT * FROM payments UNION ALL SELECT 1, 1, 1, 1, 1, 1 FROM costs')).toEqual([]);
});
