import type { SQLiteDatabase } from 'expo-sqlite';

/** More invented dawats next to the one of the first version, for people who look around first. "Start" removes them all. */
export async function addExamples(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    UPDATE dawats SET name = 'Eid dinner', held_on = date('now', 'localtime', '-1 day') WHERE id = 1;
    INSERT INTO friends (id, name) VALUES (5, 'Bilal');

    INSERT INTO dawats VALUES (2, 'Picnic at the lake', date('now', 'localtime', '-20 days')), (3, 'Chai and pakoras', date('now', 'localtime', '-48 days'));
    INSERT INTO guests VALUES (2, 1, 1), (2, 2, 1), (2, 4, 3), (2, 5, 1), (3, 1, 1), (3, 3, 1), (3, 5, 1);
    INSERT INTO costs VALUES
      (4, 2, 5, 6000, 'Boat'),
      (5, 2, 4, 5400, 'Barbecue'),
      (6, 2, 1, 1500, 'Fishing rods'),
      (7, 3, 3, 1800, 'Pakoras');
    INSERT INTO left_out VALUES (6, 2), (6, 4);
    -- Shares: Ali 2,650, Sara 1,900, Hina 5,700 for three people, Bilal 2,650.
    INSERT INTO payments VALUES
      (1, 2, 2, 5, 1900, date('now', 'localtime', '-19 days')),
      (2, 2, 1, 5, 1150, date('now', 'localtime', '-18 days')),
      (3, 2, 4, 5, 300, date('now', 'localtime', '-18 days')),
      (4, 3, 1, 3, 600, date('now', 'localtime', '-48 days')),
      (5, 3, 5, 3, 600, date('now', 'localtime', '-46 days'));
  `);
}
