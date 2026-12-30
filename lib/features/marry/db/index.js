import { openFeatureStore } from "../../../infrastructure/storage/sqlite.js";

// src/features/marry/db/index.ts
function connect() {
	const db = openFeatureStore("marry");
	db.pragma("foreign_keys = ON");
	db.exec(`--sql
  CREATE TABLE IF NOT EXISTS marry_marriages (
    marriage_id  TEXT PRIMARY KEY,
    spouse_a     TEXT NOT NULL,
    spouse_b     TEXT NOT NULL,
    favor        REAL NOT NULL DEFAULT 0,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL,
    CHECK (spouse_a < spouse_b)
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_marry_spouse_a ON marry_marriages(spouse_a);
  CREATE UNIQUE INDEX IF NOT EXISTS idx_marry_spouse_b ON marry_marriages(spouse_b);
  CREATE INDEX IF NOT EXISTS idx_marry_favor ON marry_marriages(favor DESC);

  CREATE TABLE IF NOT EXISTS marry_milestones (
    marriage_id TEXT NOT NULL REFERENCES marry_marriages(marriage_id) ON DELETE CASCADE,
    threshold INTEGER NOT NULL,
    PRIMARY KEY(marriage_id,threshold)
  );

  CREATE TABLE IF NOT EXISTS marry_children (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    marriage_id  TEXT NOT NULL,
    gender       INTEGER NOT NULL DEFAULT 2,
    name         TEXT NOT NULL,
    created_at   INTEGER NOT NULL,
    FOREIGN KEY (marriage_id) REFERENCES marry_marriages(marriage_id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_marry_children_marriage ON marry_children(marriage_id);

  CREATE TABLE IF NOT EXISTS marry_players (
    user_id      TEXT PRIMARY KEY,
    gender       INTEGER NOT NULL DEFAULT 2,
    created_at   INTEGER NOT NULL,
    updated_at   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS marry_favor_cd (
    user_id      TEXT PRIMARY KEY,
    cd_until     INTEGER NOT NULL
  );
`);
	return db;
}
let db = connect();
function cleanExpiredCd() {
	db.prepare("DELETE FROM marry_favor_cd WHERE cd_until < ?").run(Date.now());
}
function reopenMarriageDatabase() {
	if (db.open) return false;
	db = connect();
	return true;
}

export { cleanExpiredCd, db, reopenMarriageDatabase };