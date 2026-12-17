ALTER TABLE users ADD COLUMN password_hash TEXT;
CREATE TRIGGER invalidate_email_sessions AFTER UPDATE OF password_hash ON users
BEGIN
  DELETE FROM email_sessions WHERE uid=NEW.id;
END;
CREATE TRIGGER clear_changed_email AFTER UPDATE OF email ON users
WHEN lower(OLD.email)<>lower(NEW.email)
BEGIN
  UPDATE users SET password_hash=NULL WHERE id=NEW.id;
  DELETE FROM email_sessions WHERE uid=NEW.id;
END;
