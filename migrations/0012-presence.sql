-- Last activity per account, updated for every signed-in request (throttled), whatever the session type.
CREATE TABLE IF NOT EXISTS presence (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  last_seen INTEGER NOT NULL
);
