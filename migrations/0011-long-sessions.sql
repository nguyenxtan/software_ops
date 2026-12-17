-- Long-lived sessions: Google sign-ins get a server session instead of the 1-hour Google token.
-- Sessions slide: idle limit 60 days, absolute limit 365 days.
CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  email TEXT NOT NULL,
  device TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL DEFAULT (unixepoch()),
  last_seen INTEGER NOT NULL DEFAULT (unixepoch()),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_subject ON sessions(subject);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
ALTER TABLE email_sessions ADD COLUMN created INTEGER NOT NULL DEFAULT 0;
ALTER TABLE email_sessions ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0;
ALTER TABLE email_sessions ADD COLUMN device TEXT NOT NULL DEFAULT '';
-- Persistent sign-in history shown on the user management page.
ALTER TABLE users ADD COLUMN last_login INTEGER;
ALTER TABLE users ADD COLUMN last_method TEXT;
ALTER TABLE users ADD COLUMN logins INTEGER NOT NULL DEFAULT 0;
-- An email change or Google re-link drops that account's Google sessions too.
CREATE TRIGGER IF NOT EXISTS clear_google_sessions AFTER UPDATE OF email ON users
WHEN lower(OLD.email)<>lower(NEW.email)
BEGIN
  DELETE FROM sessions WHERE subject=OLD.google_sub;
END;
