-- Seed presence from activity recorded before presence tracking existed:
-- error-log entries, feedback sent, and pre-upgrade email sessions (expiry was sign-in + 1 hour).
INSERT INTO presence(email,last_seen)
SELECT email, max(t) FROM (
  SELECT u.email AS email, max(l.created) AS t FROM remark_errors l JOIN users u ON u.google_sub=l.subject GROUP BY u.email
  UNION ALL SELECT email, max(created) FROM feedback GROUP BY email
  UNION ALL SELECT email, max(expires)-3600 FROM email_sessions WHERE created=0 GROUP BY email
) WHERE t IS NOT NULL AND t>0 GROUP BY email
ON CONFLICT(email) DO UPDATE SET last_seen=max(presence.last_seen,excluded.last_seen);
