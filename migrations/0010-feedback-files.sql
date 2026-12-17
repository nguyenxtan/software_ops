-- Feedback gets a subject line and optional attachments (stored in R2).
ALTER TABLE feedback ADD COLUMN subject TEXT;
CREATE TABLE IF NOT EXISTS feedback_files (
  id INTEGER PRIMARY KEY,
  feedback_id INTEGER NOT NULL REFERENCES feedback(id),
  name TEXT NOT NULL,
  ext TEXT NOT NULL,
  size INTEGER NOT NULL,
  key TEXT NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS feedback_files_parent ON feedback_files(feedback_id);
