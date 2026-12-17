-- Last feedback id the owner has seen; drives the unread badge.
CREATE TABLE IF NOT EXISTS inbox_seen (
  subject TEXT PRIMARY KEY,
  last_id INTEGER NOT NULL DEFAULT 0
);
