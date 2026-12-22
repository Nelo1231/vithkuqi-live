PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS forum_entries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('thread','reply')),
  parent_id TEXT REFERENCES forum_entries(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  body TEXT NOT NULL,
  created TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','approved'))
);
CREATE INDEX IF NOT EXISTS forum_status_created ON forum_entries(status,created);
CREATE INDEX IF NOT EXISTS forum_parent ON forum_entries(parent_id);
CREATE TABLE IF NOT EXISTS forum_rate (
  ip_hash TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY(ip_hash,bucket)
);
