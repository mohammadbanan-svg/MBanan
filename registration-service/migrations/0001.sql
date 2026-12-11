CREATE TABLE challenges (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL,
  email_key TEXT NOT NULL, ip_key TEXT NOT NULL, digest TEXT NOT NULL,
  issued INTEGER NOT NULL, expires INTEGER NOT NULL, dispatched INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0, claim TEXT
);
CREATE INDEX challenges_email_time ON challenges(email_key, issued);
CREATE INDEX challenges_ip_time ON challenges(ip_key, issued);
CREATE INDEX challenges_issued ON challenges(issued);
CREATE TABLE registrations (
  id TEXT PRIMARY KEY, event_id TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL,
  verified_at INTEGER NOT NULL, UNIQUE(event_id,email)
);
