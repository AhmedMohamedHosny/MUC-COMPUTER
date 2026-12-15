-- 1. جدول حسابات الدخول (PBKDF2 Password Hashing + JWT)
CREATE TABLE IF NOT EXISTS auth_users (
  uid TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'doctor',
  created_at INTEGER NOT NULL
);

-- 2. مخزن المستندات الموحد (متوافق 100% مع كل الجداول والـ Subcollections)
CREATE TABLE IF NOT EXISTS docs (
  col TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (col, id)
);
CREATE INDEX IF NOT EXISTS idx_docs_col ON docs(col);
CREATE INDEX IF NOT EXISTS idx_docs_col_updated ON docs(col, updated_at);

-- 3. أسرار الجلسات على السيرفر فقط (لتوليد PIN الـ 6 ثواني + نبض اللون والشكل)
CREATE TABLE IF NOT EXISTS session_secrets (
  session_id TEXT PRIMARY KEY,
  course_id TEXT NOT NULL,
  pin_secret TEXT NOT NULL,
  geo_enforced INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

-- 4. جدول استثناءات الموقع الجغرافي (بالرقم الجامعي للتجربة أو الحالات الخاصة)
CREATE TABLE IF NOT EXISTS geo_exemptions (
  student_id TEXT PRIMARY KEY,
  reason TEXT DEFAULT '',
  created_at INTEGER NOT NULL
);
