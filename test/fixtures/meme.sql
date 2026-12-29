-- v1.1.6 (7dc378c)
--sql
  CREATE TABLE IF NOT EXISTS meme_groups (
    guild_id    TEXT PRIMARY KEY,
    qs_id       INTEGER NOT NULL DEFAULT 0,
    ans         INTEGER NOT NULL DEFAULT 0,
    degree      INTEGER NOT NULL DEFAULT 6,
    cd          INTEGER NOT NULL DEFAULT 60,
    status      TEXT    NOT NULL DEFAULT 'idle',
    updated_at  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meme_players (
    guild_id    TEXT NOT NULL,
    user_id     TEXT NOT NULL,
    score       INTEGER NOT NULL DEFAULT 0,
    updated_at  INTEGER NOT NULL,
    PRIMARY KEY (guild_id, user_id),
    FOREIGN KEY (guild_id) REFERENCES meme_groups(guild_id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_meme_players_guild_score
    ON meme_players(guild_id, score DESC);

INSERT INTO meme_groups(guild_id,updated_at) VALUES ('old-group',1); INSERT INTO meme_players VALUES ('old-group','old',51,1);
