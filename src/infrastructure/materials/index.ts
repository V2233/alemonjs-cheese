import { createHash } from 'node:crypto';
import { join, sep, relative } from 'node:path';
import { storage } from '@src/infrastructure/storage/files';
import { legacyFiles, absent } from '@src/infrastructure/storage/legacy';
import { pluginInfo } from '@src/package';
import manifests from '../../../public/materials.json' with { type: 'json' };
import { builtin } from './builtin';

export const labels = { meme: '识梗', luck: '运势' };
export type Key = keyof typeof labels;
export type Manifest = { key: Key; version: number; files: Record<string, { size: number; sha256: string }> };

export const base = manifests as Record<Key, Manifest>;
export const oldRoot = join(pluginInfo.DATA_PATH, 'materials');
export let root = oldRoot;
export const missing = new Set<string>();
export function invalidate(key: Key) {
  for (const name of missing) if (name.startsWith(labels[key] + '/')) missing.delete(name);
}
export const hash = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');
export const legacy = (key: Key) =>
  join(pluginInfo.PUBLIC_PATH, 'apps', key === 'meme' ? 'geng/question' : 'luck/luckySign');
export const installed = (key: Key) => join(root, key);
export function fileKey(path: string) {
  return relative(storage().root, path).split(sep).join('/');
}
export function reader(path: string) {
  return path.startsWith(root + sep)
    ? { io: storage().store, path: fileKey(path) }
    : { io: legacyFiles, path };
}
export async function localFile(path: string, limit: number) {
  const { io, path: id } = reader(path);
  const info = await io.stat(id);
  if (!info.isFile() || info.size > limit) throw Error('素材文件异常');
  return io.readFile(id);
}

export async function initMaterials() {
  const files = storage();
  await files.store.mkdir('materials');
  root = join(files.root, 'materials');
  for (const key of ['meme', 'luck'] as const) {
    const dir = 'materials/' + key;
    if (!(await files.store.exists(dir)) && (await files.store.exists(dir + '.previous'))) {
      await files.store.rename(dir + '.previous', dir);
    }
  }
}
export function parseManifest(key: Key, raw: string): Manifest {
  if (raw.length > 160000) throw Error('清单过大');
  const m: Manifest = JSON.parse(raw);
  const files = Object.keys(base[key].files);
  if (
    m.key !== key ||
    !Number.isSafeInteger(m.version) ||
    m.version < 1 ||
    Object.keys(m.files).length !== files.length
  )
    throw Error('素材包版本或数量不符');
  let total = 0;
  for (const name of files) {
    const entry = m.files[name];
    if (
      !entry ||
      !Number.isSafeInteger(entry.size) ||
      entry.size <= 0 ||
      entry.size > 8 * 1024 * 1024 ||
      !/^[a-f0-9]{64}$/.test(entry.sha256)
    )
      throw Error('素材索引不匹配');
    total += entry.size;
  }
  if (total > 128 * 1024 * 1024) throw Error('素材包过大');
  if (m.version === 1 && !same(m, base[key])) throw Error('基础版本校验失败');
  return m;
}
export function same(a: Manifest, b: Manifest) {
  return (
    a.version === b.version &&
    Object.keys(a.files).every(
      (n) => a.files[n].sha256 === b.files[n]?.sha256 && a.files[n].size === b.files[n]?.size
    )
  );
}
export function verifyBytes(key: Key, name: string, bytes: Buffer, manifest: Manifest) {
  const expected = manifest.files[name];
  const type = bytes.toString('hex', 0, 4);
  if (
    !expected ||
    bytes.length !== expected.size ||
    hash(bytes) !== expected.sha256 ||
    !(key === 'luck' ? type === '47494638' : type.startsWith('ffd8ff') || type === '89504e47')
  )
    throw Error('素材损坏 ' + name);
}
// 旧包只读。更新时在 FileStore 建立新版本，卸载后不重复启用旧副本。
export async function activeDir(key: Key) {
  const { store } = storage();
  const path = 'materials/' + key;
  let incomplete: string | undefined;
  if (await store.exists(path)) {
    const names = await store.readdir(path);
    if (names.some((n) => !['files', 'alternate', '.cheese'].includes(n))) return installed(key);
    // 首次安装在写图片前先标记归属。未发布清单时继续使用旧包。
    if (names.includes('.cheese')) incomplete = installed(key);
  }
  if (root === oldRoot || (await store.exists(path + '.retired'))) return incomplete;
  const old = join(oldRoot, key);
  if (await legacyFiles.exists(old)) return old;
  if (await legacyFiles.exists(old + '.previous')) return old + '.previous';
  return incomplete;
}

export async function current(key: Key, dir: string) {
  const raw = (await localFile(join(dir, 'materials.json'), 160000)).toString();
  const manifest = parseManifest(key, raw);
  const slot = JSON.parse(raw).slot === 'alternate' ? 'alternate' : 'files';
  return { manifest, slot, folder: join(dir, slot) };
}

async function namesAt(dir: string) {
  const { io, path } = reader(dir);
  return (await io.readdir(path).catch(absent)) ?? [];
}

export async function originals(key: Key) {
  const names = new Set(key === 'meme' ? builtin.keys() : []);
  for (const name of await namesAt(legacy(key))) names.add(name);
  return [...names].filter((name) => Object.hasOwn(base[key].files, name));
}

export async function original(key: Key, name: string) {
  const path = join(legacy(key), name);
  const bytes =
    (key === 'meme' ? builtin.get(name) : undefined) ?? (await localFile(path, base[key].files[name].size));
  verifyBytes(key, name, bytes, base[key]);
  return { path, bytes };
}

// 每次选题只读一次清单。读取、校验和发送共用同一份字节。
export async function catalogue(key: Key) {
  const dir = await activeDir(key);
  const pack = dir ? await current(key, dir).catch(() => undefined) : undefined;
  const names = new Set(await originals(key));
  const installedNames = new Set(pack ? await namesAt(pack.folder) : []);
  for (const name of installedNames) if (Object.hasOwn(base[key].files, name)) names.add(name);
  const damaged =
    !!dir &&
    (!pack ||
      Object.keys(pack.manifest.files).some(
        (name) => !installedNames.has(name) || missing.has(labels[key] + '/' + name)
      ));
  return { pack, damaged, names: [...names] };
}
export async function resolveMaterial(
  key: Key,
  name: string,
  source?: Awaited<ReturnType<typeof catalogue>>
) {
  if (!Object.hasOwn(base[key].files, name)) return;
  const { pack, names } = source ?? (await catalogue(key));
  const tag = labels[key] + '/' + name;
  if (pack) {
    try {
      const path = join(pack.folder, name);
      const bytes = await localFile(path, pack.manifest.files[name].size);
      verifyBytes(key, name, bytes, pack.manifest);
      missing.delete(tag);
      return { path, bytes };
    } catch {
      missing.add(tag);
    }
  }
  try {
    const data = await original(key, name);
    if (!pack) missing.delete(tag);
    return data;
  } catch {
    if (pack || key === 'meme' || names.includes(name)) missing.add(tag);
  }
}
export async function status(key: Key) {
  const { pack, names, damaged } = await catalogue(key);
  const m: Manifest | undefined = pack?.manifest;
  const count = names.length;
  const total = Object.keys(base[key].files).length;
  const source = damaged
    ? '需要修复'
    : m
      ? '已安装 v' + m.version
      : count === total
        ? '旧版完整'
        : count
          ? '内置或旧版'
          : '未安装';
  return {
    title: labels[key],
    damaged,
    managed: !!m,
    source,
    count,
    total,
    mb: (Object.values(m?.files ?? base[key].files).reduce((sum, f) => sum + f.size, 0) / 1048576).toFixed(2),
  };
}
