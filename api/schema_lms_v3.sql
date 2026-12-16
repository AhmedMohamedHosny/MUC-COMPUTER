CREATE TABLE IF NOT EXISTS course_sections (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  title TEXT NOT NULL,
  section_type TEXT DEFAULT 'custom',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sections_course ON course_sections(course_id, sort_order ASC);

CREATE TABLE IF NOT EXISTS course_files (
  id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS course_file_chunks (
  file_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  data_b64 TEXT NOT NULL,
  PRIMARY KEY (file_id, chunk_index)
);

ALTER TABLE course_materials ADD COLUMN section_id TEXT DEFAULT '';
ALTER TABLE course_materials ADD COLUMN file_id TEXT DEFAULT '';
