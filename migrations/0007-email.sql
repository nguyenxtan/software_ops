CREATE TABLE email_codes (
  email TEXT PRIMARY KEY,
  digest TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE email_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX email_limit_expiry ON email_limits(expires);
CREATE TABLE email_sessions (
  digest TEXT PRIMARY KEY,
  uid INTEGER NOT NULL,
  email TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX email_session_expiry ON email_sessions(expires);
CREATE TRIGGER link_email_history AFTER UPDATE OF google_sub ON users
WHEN OLD.google_sub LIKE 'mail:%'
BEGIN
  UPDATE remark_errors SET subject=NEW.google_sub WHERE subject=OLD.google_sub;
END;
