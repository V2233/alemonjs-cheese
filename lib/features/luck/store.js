import { openFeatureStore } from "../../infrastructure/storage/sqlite.js";

// src/features/luck/store.ts
function connect() {
	const db = openFeatureStore("luck");
	db.exec(`--sql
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
`);
	return db;
}
let db = connect();
function prepareStatements() {
	return {
		stmtGetUser: db.prepare(`--sql 
  SELECT * FROM luck_users WHERE user_id = ?
`),
		stmtGetHistory: db.prepare(`--sql 
  SELECT luck_id as id, ts FROM luck_history WHERE user_id = ? ORDER BY ts ASC, luck_history.id ASC  
`),
		stmtUpsertUser: db.prepare(`--sql
  INSERT INTO luck_users (user_id, debris, is_tested, curse_nums, bless_nums, updated_at)
  VALUES (@user_id, @debris, @is_tested, @curse_nums, @bless_nums, @updated_at)
  ON CONFLICT(user_id) DO UPDATE SET
    debris = @debris,
    is_tested = @is_tested,
    curse_nums = @curse_nums,
    bless_nums = @bless_nums,
    updated_at = @updated_at
`),
		stmtInsertHistory: db.prepare(`--sql
  INSERT INTO luck_history (user_id, luck_id, ts) VALUES (?, ?, ?)
`),
		stmtDeleteHistoryBefore: db.prepare(`--sql
  DELETE FROM luck_history
  WHERE user_id = ? AND id NOT IN (
    SELECT id FROM luck_history WHERE user_id = ? ORDER BY ts DESC, id DESC LIMIT ?
  )
`),
		stmtResetAllTested: db.prepare(`--sql
  UPDATE luck_users SET is_tested = 0, updated_at = ?  
`),
		stmtResetExpired: db.prepare(`--sql
  UPDATE luck_users SET is_tested = 0, updated_at = ?
  WHERE is_tested = 1 AND NOT EXISTS (
    SELECT 1 FROM luck_history
    WHERE user_id = luck_users.user_id AND ts >= ?
  )
`),
		stmtGetAllUserIds: db.prepare(`--sql
  SELECT user_id FROM luck_users
`),
		stmtGetRankInGroup: db.prepare(`--sql
  SELECT user_id as userId, debris
  FROM luck_users
  WHERE user_id IN (SELECT value FROM json_each(?))
  ORDER BY debris DESC, user_id ASC
`)
	};
}
let statements = prepareStatements();
function reopenLuckStore() {
	if (db.open) return;
	db = connect();
	statements = prepareStatements();
}
/** 读取单个用户完整数据 */
function getUser(userId) {
	const row = statements.stmtGetUser.get(userId);
	if (!row) return null;
	const history = statements.stmtGetHistory.all(userId);
	const last = history.at(-1);
	const testedToday = !!row.is_tested && !!last && new Date(last.ts).toDateString() === (/* @__PURE__ */ new Date()).toDateString();
	return {
		userId: row.user_id,
		debris: row.debris,
		isTested: testedToday,
		curseNums: row.curse_nums ?? 0,
		blessNums: row.bless_nums ?? 0,
		list: history
	};
}
/** 确保用户存在（不存在则创建空记录） */
function ensureUser(userId) {
	let user = getUser(userId);
	if (!user) {
		statements.stmtUpsertUser.run({
			user_id: userId,
			debris: 0,
			is_tested: 0,
			curse_nums: 0,
			bless_nums: 0,
			updated_at: Date.now()
		});
		user = {
			userId,
			debris: 0,
			isTested: false,
			curseNums: 0,
			blessNums: 0,
			list: []
		};
	}
	return user;
}
/** 保存用户状态（不包含历史 list） */
function saveUser(user) {
	statements.stmtUpsertUser.run({
		user_id: user.userId,
		debris: user.debris,
		is_tested: user.isTested ? 1 : 0,
		curse_nums: user.curseNums,
		bless_nums: user.blessNums,
		updated_at: Date.now()
	});
}
/** 添加一条历史记录，并裁剪至最多 keep 条 */
function addHistory(userId, luckId, ts, keep = 7) {
	db.transaction(() => {
		statements.stmtInsertHistory.run(userId, luckId, ts);
		statements.stmtDeleteHistoryBefore.run(userId, userId, keep);
	})();
}
/** 替换最后一条历史记录 */
function replaceLastHistory(userId, luckId, ts) {
	const last = db.prepare("SELECT id FROM luck_history WHERE user_id = ? ORDER BY ts DESC, id DESC LIMIT 1").get(userId);
	if (last) db.prepare("UPDATE luck_history SET luck_id = ?, ts = ? WHERE id = ?").run(luckId, ts, last.id);
	else statements.stmtInsertHistory.run(userId, luckId, ts);
}
function resetExpiredTested() {
	const now = Date.now();
	const midnight = new Date(now).setHours(0, 0, 0, 0);
	statements.stmtResetExpired.run(now, midnight);
}
/** 主人手动刷新时重置全部用户。 */
function resetAllTested() {
	statements.stmtResetAllTested.run(Date.now());
}
/** 获取全部用户 ID */
function getAllUserIds() {
	return statements.stmtGetAllUserIds.all().map((r) => r.user_id);
}
/** 获取群内用户排行榜 */
function getGroupRank(userIds) {
	if (userIds.length === 0) return [];
	return statements.stmtGetRankInGroup.all(JSON.stringify(userIds));
}

export { addHistory, db, ensureUser, getAllUserIds, getGroupRank, getUser, reopenLuckStore, replaceLastHistory, resetAllTested, resetExpiredTested, saveUser };