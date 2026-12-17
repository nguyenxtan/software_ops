CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL,
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 2000),
  created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS feedback_sender ON feedback(email, created);
