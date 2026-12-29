-- v1.1.6 (7dc378c)
--sql
  CREATE TABLE IF NOT EXISTS luck_users (
    user_id     TEXT PRIMARY KEY,
    debris      INTEGER NOT NULL DEFAULT 0,
    is_tested   INTEGER NOT NULL DEFAULT 0,
    curse_nums  INTEGER DEFAULT 0,
    bless_nums  INTEGER DEFAULT 0,
    updated_at  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS luck_history (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   TEXT NOT NULL,
    luck_id   INTEGER NOT NULL,
    ts        INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES luck_users(user_id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_luck_history_user ON luck_history(user_id, ts);
  CREATE INDEX IF NOT EXISTS idx_luck_users_debris ON luck_users(debris DESC);

INSERT INTO luck_users VALUES ('old',42,1,0,0,1); INSERT INTO luck_history(user_id,luck_id,ts) VALUES ('old',3,1);
