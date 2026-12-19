CREATE TABLE IF NOT EXISTS wall_reports (
  kind TEXT NOT NULL CHECK (kind IN ('doodle', 'message')),
  post_id TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('inappropriate', 'harassment', 'spam', 'other')),
  PRIMARY KEY (kind, post_id, reporter)
);

CREATE TABLE IF NOT EXISTS blocked_drawings (
  fingerprint TEXT PRIMARY KEY
);
