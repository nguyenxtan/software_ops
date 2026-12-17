CREATE TABLE remark_errors (
  id INTEGER PRIMARY KEY,
  subject TEXT NOT NULL,
  created INTEGER NOT NULL DEFAULT (unixepoch()),
  issues TEXT NOT NULL
);
CREATE INDEX remark_history ON remark_errors(subject, id DESC);
