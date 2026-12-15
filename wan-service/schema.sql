CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY, day TEXT NOT NULL, task TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS jobs_day ON jobs(day);
