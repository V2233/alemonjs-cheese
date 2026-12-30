import { storage, writeAtomic } from '@src/infrastructure/storage/files';
import { legacyCache, absent } from '@src/infrastructure/storage/legacy';
import logo from '../../../public/cheese.png';
import { hash, missing } from './index';

const dir = 'cache/remote';
const limit = 64 * 1024 * 1024;
const maxFile = 8 * 1024 * 1024;
const ttl = 86400000;
export async function stopCache() {
  generation++;
  inflight.clear();
  await writes;
}

type Entry = { size: number; used: number; remove: () => Promise<void> };

function backends() {
  const { store } = storage();
  return [
    {
      readdir: () => store.readdir(dir),
      stat: (name: string) => store.stat(dir + '/' + name),
      readFile: (name: string) => store.readFile(dir + '/' + name),
      unlink: (name: string) => store.unlink(dir + '/' + name),
    },
    legacyCache,
  ];
}
// 只跳过被存储层明确拒绝的链接或特殊文件，权限及其他读写错误仍向上报告。
function skipUnsafeEntry(error: unknown) {
  if (error instanceof Error && error.message.includes('不允许链接')) return;
  return absent(error);
}
async function entries() {
  const result: Entry[] = [];
  for (const backend of backends()) {
    const names = await backend.readdir().catch(absent);
    const list = names ?? [];
    for (let i = 0; i < list.length; i += 16) {
      await Promise.all(
        list.slice(i, i + 16).map(async (name) => {
          if (!/^[0-9a-f]{64}\.img$/.test(name)) return;

          const info = await backend.stat(name).catch(skipUnsafeEntry);
          if (info?.isFile())
            result.push({
              size: info.size,
              used: Math.max(info.atimeMs, info.mtimeMs),
              remove: () => backend.unlink(name).catch(absent),
            });
        })
      );
    }
  }
  return result.sort((a, b) => b.used - a.used);
}

export async function cacheSize() {
  return (await entries()).reduce((n, e) => n + e.size, 0);
}

async function trim(clear: boolean) {
  let total = 0;
  for (const entry of await entries()) {
    if (
      clear ||
      !entry.size ||
      entry.size > maxFile ||
      Date.now() - entry.used >= ttl ||
      total + entry.size > limit
    )
      await entry.remove();
    else total += entry.size;
  }
}

// 只串行化落盘和清理，网络请求仍可并发。清理前发起的下载不能重新填满缓存。
let writes = Promise.resolve();
let generation = 0;
let clearing = Promise.resolve();
function enqueue(job: () => Promise<void>) {
  const task = writes.then(job);
  writes = task.catch(() => {});
  return task;
}
export function trimCache(clear = false) {
  if (clear) {
    generation++;
    inflight.clear();
    const task = enqueue(() => trim(true));
    clearing = writes;
    return task;
  }
  return enqueue(() => trim(false));
}

const inflight = new Map<string, Promise<Buffer>>();
export function downloadImage(url: string) {
  const id = hash(url);
  const task = inflight.get(id);
  if (task) return task;
  const next = load(url, id, generation).finally(() => {
    if (inflight.get(id) === next) inflight.delete(id);
  });
  inflight.set(id, next);
  return next;
}

async function cached(name: string) {
  for (const backend of backends()) {
    const info = await backend.stat(name).catch(skipUnsafeEntry);
    if (
      !info?.isFile() ||
      !info.size ||
      info.size > maxFile ||
      Date.now() - Math.max(info.atimeMs, info.mtimeMs) >= ttl
    )
      continue;
    const bytes = await backend.readFile(name);
    if (bytes.length === info.size) {
      return bytes;
    }
  }
}

async function load(url: string, id: string, version: number) {
  const name = id + '.img';
  try {
    await clearing;
    const hit = version === generation ? await cached(name) : undefined;
    if (hit) return hit;
  } catch {
    // 存储不可用时仍允许直接下载。
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok || !res.body || Number(res.headers.get('content-length')) > maxFile)
    throw Error('素材下载失败');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > maxFile) throw Error('图片过大');
    chunks.push(Buffer.from(chunk));
  }
  const bytes = Buffer.concat(chunks);
  if (!size || !/^image\//i.test(res.headers.get('content-type') ?? '')) throw Error('素材格式错误');
  await enqueue(async () => {
    if (version !== generation) return;
    await writeAtomic(dir + '/' + name, bytes);
    await trim(false);
  }).catch(() => {
    /* 缓存写入失败不影响展示 */
  });
  return bytes;
}
export async function answerImage(url: string, id: number) {
  const tag = '识梗答案/' + id;
  try {
    const target = new URL(url);
    if (!/^i[012]\.hdslb\.com$/.test(target.hostname)) throw Error();
    target.protocol = 'https:';
    const data = await downloadImage(target.href);
    missing.delete(tag);
    return 'data:image/jpeg;base64,' + data.toString('base64');
  } catch {
    missing.add(tag);
    return logo;
  }
}
