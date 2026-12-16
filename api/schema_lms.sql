CREATE TABLE IF NOT EXISTS course_materials (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  doctor_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  file_url TEXT NOT NULL,
  file_type TEXT DEFAULT 'pdf',
  lecture_number INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_materials_course ON course_materials(course_id, created_at DESC);

CREATE TABLE IF NOT EXISTS quizzes (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  doctor_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  questions_json TEXT NOT NULL,
  total_marks REAL NOT NULL DEFAULT 10,
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  starts_at INTEGER DEFAULT 0,
  ends_at INTEGER DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 0,
  settings_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quizzes_course ON quizzes(course_id, created_at DESC);

CREATE TABLE IF NOT EXISTS quiz_submissions (
  id TEXT PRIMARY KEY,
  quiz_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT DEFAULT '',
  answers_json TEXT NOT NULL,
  score REAL NOT NULL DEFAULT 0,
  total_marks REAL NOT NULL DEFAULT 10,
  tab_switches INTEGER NOT NULL DEFAULT 0,
  submitted_at INTEGER NOT NULL,
  UNIQUE(quiz_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_qsub_quiz ON quiz_submissions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_qsub_student ON quiz_submissions(student_id, course_id);
