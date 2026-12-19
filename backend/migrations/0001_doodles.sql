CREATE TABLE IF NOT EXISTS doodles (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  message TEXT NOT NULL,
  png BLOB,
  created_at TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1))
);
CREATE INDEX IF NOT EXISTS doodles_by_status ON doodles (approved, sequence DESC);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  accepting INTEGER NOT NULL CHECK (accepting IN (0, 1))
);
INSERT OR IGNORE INTO settings VALUES (1, 1);

CREATE TABLE IF NOT EXISTS submission_limits (
  client TEXT NOT NULL,
  window INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (client, window)
);
CREATE INDEX IF NOT EXISTS limits_by_window ON submission_limits (window);
