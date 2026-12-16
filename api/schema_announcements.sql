CREATE TABLE IF NOT EXISTS course_announcements (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  doctor_id TEXT NOT NULL,
  doctor_name TEXT DEFAULT '',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'normal',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ann_course ON course_announcements(course_id, created_at DESC);
