import { createRequire } from 'node:module';
import type { Database } from 'alemonjs-shared-store/better-sqlite3';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pluginInfo } from '@src/package';

const DatabaseCtor: new (file: string) => Database = createRequire(import.meta.url)(
  'alemonjs-shared-store/better-sqlite3'
).default;

const connections = new Set<Database>();
export function closeStores() {
  for (const db of connections) if (db.open) db.close();
  connections.clear();
}
export function openFeatureStore(name: 'luck' | 'marry' | 'meme'): Database {
  const dir = join(pluginInfo.DATA_PATH, name + '-data');
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseCtor(join(dir, name + 'DB.sqlite'));
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  connections.add(db);
  return db;
}
