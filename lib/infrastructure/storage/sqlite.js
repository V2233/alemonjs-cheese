import { pluginInfo } from "../../package.js";
import { createRequire } from "node:module";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

// src/infrastructure/storage/sqlite.ts
const driver = createRequire(import.meta.url)("alemonjs-shared-store/better-sqlite3");
const DatabaseCtor = typeof driver === "function" ? driver : driver.default;
const connections = /* @__PURE__ */ new Set();
function closeStores() {
	for (const db of connections) if (db.open) db.close();
	connections.clear();
}
function openFeatureStore(name) {
	const dir = join(pluginInfo.DATA_PATH, name + "-data");
	mkdirSync(dir, { recursive: true });
	const db = new DatabaseCtor(join(dir, name + "DB.sqlite"));
	db.pragma("journal_mode = WAL");
	db.pragma("synchronous = NORMAL");
	connections.add(db);
	return db;
}

export { closeStores, openFeatureStore };