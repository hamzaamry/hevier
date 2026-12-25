// SQL for putting the catalogue's exercises in the database (db/library/seedLibrary.ts).

// Every exercise's name and catalogue link, to see which catalogue entries already have a row.
export const SELECT_EXERCISE_NAMES_AND_LINKS = 'SELECT name, catalogue_id FROM exercises';

// Library exercises, `rows` of them in one statement: from the catalogue, not made by the user.
// Per row: id, name, type, catalogue_id, body_part, target_muscle, secondary_muscles, equipment,
// category, description, instructions.
export function insertLibraryRowsSql(rows: number): string {
  const row = '(?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)';
  return `
  INSERT INTO exercises (id, name, type, catalogue_id, is_custom, user_created, body_part, target_muscle, secondary_muscles,
                         equipment, category, description, instructions)
  VALUES ${Array(rows).fill(row).join(', ')}`;
}
