import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'dawat-splitter.db';

/**
 * Each entry moves the database one version up. Never edit an entry that has shipped: add a new one.
 */
const MIGRATIONS = [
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
];

export async function prepareDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]!);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
