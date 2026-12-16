CREATE TABLE IF NOT EXISTS student_device_locks (
  student_id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL UNIQUE,
  device_name TEXT DEFAULT '',
  bound_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sdl_device ON student_device_locks(device_id);
