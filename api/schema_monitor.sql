CREATE TABLE IF NOT EXISTS staff_usage (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'doctor',
  login_count INTEGER NOT NULL DEFAULT 0,
  last_login_at INTEGER DEFAULT 0,
  last_active_at INTEGER DEFAULT 0,
  reads_count INTEGER NOT NULL DEFAULT 0,
  writes_count INTEGER NOT NULL DEFAULT 0,
  deletes_count INTEGER NOT NULL DEFAULT 0,
  sessions_opened INTEGER NOT NULL DEFAULT 0,
  last_ip_country TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS staff_activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT,
  email TEXT,
  role TEXT,
  action TEXT NOT NULL,
  collection TEXT DEFAULT '',
  details TEXT DEFAULT '',
  op_count INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_created ON staff_activity_logs(created_at DESC);
