CREATE TABLE pending_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  role TEXT NOT NULL CHECK(role IN ('user','admin'))
);
CREATE INDEX users_email ON users(email COLLATE NOCASE);

-- Bind each preassignment once, in the transaction that records the Google account.
CREATE TRIGGER claim_new_user AFTER INSERT ON users
WHEN EXISTS(SELECT 1 FROM pending_users WHERE email=NEW.email)
BEGIN
  UPDATE users SET role=(SELECT role FROM pending_users WHERE email=NEW.email) WHERE id=NEW.id;
  DELETE FROM pending_users WHERE email=NEW.email;
END;
CREATE TRIGGER claim_changed_email AFTER UPDATE OF email ON users
WHEN EXISTS(SELECT 1 FROM pending_users WHERE email=NEW.email)
BEGIN
  UPDATE users SET role=(SELECT role FROM pending_users WHERE email=NEW.email) WHERE id=NEW.id;
  DELETE FROM pending_users WHERE email=NEW.email;
END;
