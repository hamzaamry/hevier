// Tape measurements (cm) and progress photos (files in media/). Body weight stays in body_weights.
export const sql = `
CREATE TABLE measurements (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  logged_at TEXT NOT NULL,
  value_cm REAL NOT NULL
);
CREATE TABLE progress_photos (
  id TEXT PRIMARY KEY,
  pose TEXT NOT NULL,
  taken_at TEXT NOT NULL,
  file TEXT NOT NULL
);
CREATE INDEX idx_measurements_logged_at ON measurements (logged_at);
CREATE INDEX idx_progress_photos_taken_at ON progress_photos (taken_at);
`;
