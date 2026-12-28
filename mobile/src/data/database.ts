import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../kit/data/database';
import { addExamples } from './examples';

export const DATABASE_NAME = 'dawat-splitter.db';

/**
 * Each entry moves the database one version up. Never edit an entry that has shipped: add a new one.
 */
export const MIGRATIONS = [
  `CREATE TABLE friends (
     id INTEGER PRIMARY KEY,
     name TEXT NOT NULL COLLATE NOCASE UNIQUE
   );
   CREATE TABLE expenses (
     id INTEGER PRIMARY KEY,
     friend_id INTEGER NOT NULL REFERENCES friends(id),
     -- Whole rupees.
     amount INTEGER NOT NULL CHECK (amount > 0),
     purpose TEXT NOT NULL
   );

   -- An example dawat, so the first screen is not empty.
   INSERT INTO friends (id, name) VALUES (1, 'Ali'), (2, 'Sara'), (3, 'Omar'), (4, 'Hina');
   INSERT INTO expenses (friend_id, amount, purpose) VALUES
     (1, 9600, 'Biryani for 12'),
     (2, 2400, 'Drinks and ice'),
     (3, 4000, 'Kebabs');`,

  `CREATE TABLE dawats (id INTEGER PRIMARY KEY, name TEXT NOT NULL, held_on TEXT NOT NULL);

   -- heads: how many people this friend pays for.
   CREATE TABLE guests (
     dawat_id INTEGER NOT NULL REFERENCES dawats (id) ON DELETE CASCADE,
     friend_id INTEGER NOT NULL REFERENCES friends (id),
     heads INTEGER NOT NULL DEFAULT 1 CHECK (heads BETWEEN 1 AND 20),
     PRIMARY KEY (dawat_id, friend_id)
   );

   -- Only a guest can pay, and a guest who has paid cannot leave.
   CREATE TABLE costs (
     id INTEGER PRIMARY KEY,
     dawat_id INTEGER NOT NULL REFERENCES dawats (id) ON DELETE CASCADE,
     friend_id INTEGER NOT NULL,
     amount INTEGER NOT NULL CHECK (amount > 0),
     purpose TEXT NOT NULL,
     FOREIGN KEY (dawat_id, friend_id) REFERENCES guests (dawat_id, friend_id)
   );
   CREATE INDEX costs_of_dawat ON costs (dawat_id);

   -- Guests who do not share a cost.
   CREATE TABLE left_out (
     cost_id INTEGER NOT NULL REFERENCES costs (id) ON DELETE CASCADE,
     friend_id INTEGER NOT NULL REFERENCES friends (id),
     PRIMARY KEY (cost_id, friend_id)
   );

   -- Money that went from one guest to another.
   CREATE TABLE payments (
     id INTEGER PRIMARY KEY,
     dawat_id INTEGER NOT NULL REFERENCES dawats (id) ON DELETE CASCADE,
     from_id INTEGER NOT NULL,
     to_id INTEGER NOT NULL CHECK (to_id <> from_id),
     amount INTEGER NOT NULL CHECK (amount > 0),
     paid_on TEXT NOT NULL,
     FOREIGN KEY (dawat_id, from_id) REFERENCES guests (dawat_id, friend_id),
     FOREIGN KEY (dawat_id, to_id) REFERENCES guests (dawat_id, friend_id)
   );
   CREATE INDEX payments_of_dawat ON payments (dawat_id);

   -- Until now there was one dawat without a name.
   INSERT INTO dawats SELECT 1, 'My dawat', date('now', 'localtime') WHERE EXISTS (SELECT 1 FROM friends);
   INSERT INTO guests (dawat_id, friend_id) SELECT 1, id FROM friends ORDER BY id;
   INSERT INTO costs (id, dawat_id, friend_id, amount, purpose) SELECT id, 1, friend_id, amount, purpose FROM expenses;
   DROP TABLE expenses;

   -- examples: 1 while a new installation holds invented examples. Only these may "Start" on the welcome pages delete.
   CREATE TABLE welcome (id INTEGER PRIMARY KEY CHECK (id = 1), examples INTEGER NOT NULL CHECK (examples IN (0, 1)));
   INSERT INTO welcome VALUES (1, 0);`,
];

/** Everything the person has written, parents before children. */
export const TABLES = ['friends', 'dawats', 'guests', 'costs', 'left_out', 'payments'];

export async function prepareDatabase(db: SQLiteDatabase): Promise<void> {
  const before = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  await migrate(db, MIGRATIONS);
  // Only a new installation gets examples. Whoever used version 1 keeps exactly what they had.
  if (before === 0) {
    await addExamples(db);
    await db.execAsync('UPDATE welcome SET examples = 1');
  }
}
