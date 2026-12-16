CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  device_id TEXT DEFAULT '',
  question_order_json TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  UNIQUE(quiz_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_qatt_lookup ON quiz_attempts(quiz_id, student_id);
