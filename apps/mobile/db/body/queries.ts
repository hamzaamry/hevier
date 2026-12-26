// SQL for the measurements and progress photos (app/body/).

export const SELECT_MEASUREMENTS = `
  SELECT id, kind, logged_at, value_cm
  FROM measurements
  ORDER BY logged_at DESC`;

export const INSERT_MEASUREMENT = 'INSERT INTO measurements (id, kind, logged_at, value_cm) VALUES (?, ?, ?, ?)';

export const DELETE_MEASUREMENT = 'DELETE FROM measurements WHERE id = ?';

export const SELECT_PROGRESS_PHOTOS = `
  SELECT id, pose, taken_at, file
  FROM progress_photos
  ORDER BY taken_at DESC`;

export const INSERT_PROGRESS_PHOTO = 'INSERT INTO progress_photos (id, pose, taken_at, file) VALUES (?, ?, ?, ?)';

export const DELETE_PROGRESS_PHOTO = 'DELETE FROM progress_photos WHERE id = ?';
