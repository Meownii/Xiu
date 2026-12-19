CREATE TABLE IF NOT EXISTS messages (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 1000),
  created_at TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1))
);
CREATE INDEX IF NOT EXISTS messages_by_status ON messages (approved, sequence DESC);

-- Keep previous text. Captions combined with a drawing must be reviewed separately.
INSERT INTO messages (id, message, created_at, approved)
SELECT id, message, created_at, CASE WHEN png IS NULL THEN approved ELSE 0 END
FROM doodles WHERE length(message) > 0 ORDER BY sequence;

DELETE FROM doodles WHERE png IS NULL;
ALTER TABLE doodles DROP COLUMN message;
