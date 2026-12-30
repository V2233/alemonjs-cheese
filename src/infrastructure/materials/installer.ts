import { join } from 'node:path';
import { storage, writeAtomic } from '@src/infrastructure/storage/files';
import Cfg from '@src/app/config';
import {
  activeDir,
  base,
  current,
  installed,
  invalidate,
  labels,
  localFile,
  missing,
  oldRoot,
  original,
  originals,
  parseManifest,
  reader,
  root,
  same,
  verifyBytes,
  type Key,
  type Manifest,
} from './index';
const repo = 'https://github.com/V2233/alemonjs-cheese.git';
const pending = new Map<Key, Promise<string>>();
type Action = '安装' | '更新' | '修复' | '检查' | '卸载';
export const busy = (key: Key) => pending.has(key);

async function bundle(key: Key) {
  const preferred = join(root, 'bundles', key);
  const fallback = join(oldRoot, 'bundles', key);
  for (const dir of new Set([preferred, fallback])) {
    const { io, path } = reader(dir);
    if (await io.exists(path)) return dir;
  }
}
async function check(key: Key) {
  const dir = await activeDir(key);
  const pack = dir ? await current(key, dir) : undefined;
  const names = pack
    ? Object.keys(pack.manifest.files)
    : [
        ...new Set([
          ...(key === 'meme' ? Array.from({ length: 24 }, (_, i) => i + '.png') : []),
          ...(await originals(key)),
        ]),
      ];
  if (!names.length) return labels[key] + '未选装';
  let bad = 0;
  for (const name of names) {
    const tag = labels[key] + '/' + name;
    try {
      if (pack)
        verifyBytes(
          key,
          name,
          await localFile(join(pack.folder, name), pack.manifest.files[name].size),
          pack.manifest
        );
      else await original(key, name);
      missing.delete(tag);
    } catch {
      bad++;
      missing.add(tag);
    }
  }
  if (bad) throw Error('缺失或损坏 ' + bad + ' 张');
  return labels[key] + '校验通过，共 ' + names.length + ' 张';
}
async function source(key: Key, url: string, offline?: string) {
  if (!url && offline) return (name: string, limit: number) => localFile(join(offline, name), limit);
  const git = await import('isomorphic-git');
  const { default: http } = await import('isomorphic-git/http/node');
  const { memfs } = await import('memfs');
  const { fs } = memfs();
  const dir = '/repo';
  const options = { dir, fs, cache: {} };
  const signal = AbortSignal.timeout(120000);
  await git.clone({
    ...options,
    http: { request: (req) => http.request({ ...req, signal }) },
    url,
    ref: 'materials-' + key,
    depth: 1,
    singleBranch: true,
    noTags: true,
    noCheckout: true,
  });
  const oid = await git.resolveRef({ ...options, ref: 'HEAD' });
  const paths = await git.listFiles({ ...options, ref: 'HEAD' });
  if (paths.length !== Object.keys(base[key].files).length + 1) throw Error('分支文件数量不符');
  return async (filepath: string, limit: number) => {
    const result = await git.readBlob({ ...options, oid, filepath });
    if (result.blob.length > limit) throw Error('文件超过限制');
    return Buffer.from(result.blob);
  };
}
async function trust(key: Key, m: Manifest, url: string, old?: Manifest) {
  if (m.version < (old?.version ?? 1)) throw Error('禁止降级');
  if (old && old.version === m.version && !same(old, m)) throw Error('同版本内容变化');
  if (m.version === 1 || url === repo || (old && same(old, m))) return;
  const response = await fetch(
    'https://raw.githubusercontent.com/V2233/alemonjs-cheese/materials-' + key + '/materials.json',
    { signal: AbortSignal.timeout(8000), redirect: 'error' }
  );
  if (!response.ok || !same(m, parseManifest(key, await response.text()))) throw Error('无法验证镜像版本');
}

const slots = ['files', 'alternate'] as const;
// 拒绝处理用户额外存放的内容。未安装时只允许上次清理留下的空目录。
async function managed(key: Key, dir: string) {
  const { io, path } = reader(dir);
  const names = await io.readdir(path);
  if (!names.includes('.cheese') || (await localFile(join(dir, '.cheese'), 64)).toString() !== key)
    throw Error('非受管目录');
  if (names.some((n) => !['.cheese', 'materials.json', ...slots].includes(n))) throw Error('目录含额外文件');
  if (names.includes('materials.json') && !(await io.stat(path + '/materials.json')).isFile())
    throw Error('素材目录含额外文件');
  for (const slot of slots) {
    if (!names.includes(slot)) continue;
    const folder = path + '/' + slot;
    for (const file of await io.readdir(folder)) {
      if (!Object.hasOwn(base[key].files, file) || !(await io.stat(folder + '/' + file)).isFile())
        throw Error('素材目录含额外文件');
    }
  }
}

export async function canUninstall(key: Key) {
  try {
    const dir = await activeDir(key);
    if (!dir) return false;
    await managed(key, dir);
    return true;
  } catch {
    return false;
  }
}
async function emptySlot(key: Key, slot: string) {
  const { store } = storage();
  const folder = 'materials/' + key + '/' + slot;
  if (!(await store.exists(folder))) return;
  for (const name of await store.readdir(folder)) {
    if (!Object.hasOwn(base[key].files, name)) throw Error('素材目录含额外文件');
    await store.unlink(folder + '/' + name);
  }
}
async function run(key: Key, action: Action) {
  const label = labels[key];
  const dir = await activeDir(key);
  const dest = installed(key);
  const prev = dir ? await current(key, dir).catch(() => undefined) : undefined;
  const old = prev?.manifest;
  const { store } = storage();
  const path = 'materials/' + key;
  if (action === '检查') return check(key);
  if (action === '安装' && old) return label + '已安装，可检查或更新';
  if (action === '更新' && !dir) return label + '未安装，跳过更新';
  if (action === '更新' && old) {
    // 先查清单，未变时无需再拉取整个分支。Raw 不可用时继续走 Git 镜像。
    try {
      const response = await fetch(
        'https://raw.githubusercontent.com/V2233/alemonjs-cheese/materials-' + key + '/materials.json',
        { signal: AbortSignal.timeout(6000), redirect: 'error' }
      );
      if (response.ok && same(old, parseManifest(key, await response.text())))
        return label + '已是 v' + old.version;
    } catch {
      /* 交由后续 Git 下载和版本校验处理 */
    }
  }
  if (action === '修复') {
    try {
      return await check(key);
    } catch {
      /* 校验失败才重装 */
    }
  }

  if (dir) await managed(key, dir);
  if (action === '卸载') {
    if (!dir) return label + '无可卸载的受管包';
    await writeAtomic(path + '.retired', key);
    if (dir === dest) {
      // 先撤下清单。撤下失败时，当前版本所需文件仍然完整。
      if (await store.exists(path + '/materials.json')) await store.unlink(path + '/materials.json');
      for (const slot of slots) await emptySlot(key, slot);
      await store.unlink(path + '/.cheese');
    }
    invalidate(key);
    return label + '已卸载，保留内置及旧版素材';
  }
  // 清单损坏时无法判断哪个目录是上一个有效版本，优先选择空目录。
  let slot = dir === dest && prev?.slot === 'files' ? 'alternate' : 'files';
  if (
    dir === dest &&
    !prev &&
    (await store.exists(path + '/files')) &&
    (await store.readdir(path + '/files')).length
  )
    slot = 'alternate';
  const offline = await bundle(key);
  const mirrors = Cfg.getConfig('materials')?.mirrors;
  const urls = (Array.isArray(mirrors) ? mirrors : [])
    .filter((v) => typeof v === 'string' && v.startsWith('https://'))
    .map((v) => v.replace('{url}', repo));
  urls.push(repo);
  if (offline) {
    if (action === '更新') urls.push('');
    else urls.unshift('');
  }
  const errors: string[] = [];
  for (const url of new Set(urls)) {
    const folder = path + '/' + slot;
    const written: string[] = [];
    let marked = false;
    try {
      const read = await source(key, url, offline);
      const manifest = await read('materials.json', 160000);
      const pack = parseManifest(key, manifest.toString());
      await trust(key, pack, url, old);
      if (old && same(old, pack) && action === '更新') return label + '已是 v' + old.version;

      await store.mkdir(folder);
      if (dir !== dest) {
        if (await store.exists(path + '/.cheese')) {
          // 旧包仍在使用。仅接管中断后留下、且通过归属和内容检查的目录。
          await managed(key, dest);
          if (await store.exists(path + '/materials.json')) throw Error('素材包已变更，请重试');
        } else {
          for (const entry of await store.readdir(path)) {
            if (!slots.some((s) => s === entry) || (await store.readdir(path + '/' + entry)).length)
              throw Error('非受管目录');
          }
          await writeAtomic(path + '/.cheese', key, { expected: null, tempPrefix: path });
          marked = true;
        }
      }
      await emptySlot(key, slot);
      // 先写非活动目录，再原子发布清单。下载或校验失败不影响当前版本。
      for (const [name, entry] of Object.entries(pack.files)) {
        const data = await read('files/' + name, entry.size);
        verifyBytes(key, name, data, pack);
        const file = folder + '/' + name;
        written.push(file);
        await store.writeFile(file, data);
      }
      await writeAtomic(path + '/materials.json', JSON.stringify({ ...pack, slot }), { tempPrefix: path });
      invalidate(key);
      if (dir === dest) await emptySlot(key, slot === 'files' ? 'alternate' : 'files').catch(() => {});
      return label + action + '成功 v' + pack.version + ' · ' + Object.keys(pack.files).length + ' 张';
    } catch (error) {
      for (const file of written) await store.unlink(file).catch(() => {});
      if (marked && !(await store.readdir(folder)).length)
        await store.unlink(path + '/.cheese').catch(() => {});
      const reason = error instanceof Error ? error.message : '';
      errors.push(
        (url ? (url === repo ? 'GitHub' : '镜像') : '离线包') +
          ' ' +
          (/^[\u4e00-\u9fa5]/.test(reason) ? reason.slice(0, 45) : '下载或读取失败')
      );
    }
  }
  throw Error(errors.join('，'));
}
export function manage(key: Key, action: Action) {
  if (busy(key)) return Promise.resolve(labels[key] + '正在处理，请稍后查询');
  const task = run(key, action).finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}

export async function finishInstalls() {
  await Promise.allSettled([...pending.values()]);
}
