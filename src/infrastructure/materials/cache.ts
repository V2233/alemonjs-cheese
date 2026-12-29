import { join } from 'node:path';
import {
  mkdirSync,
  readdirSync,
  lstatSync,
  unlinkSync,
  writeFileSync,
  readFileSync,
  utimesSync,
  existsSync,
} from 'node:fs';
import { pluginInfo } from '@src/package';
import { hash, missing } from './index';
const dir = join(pluginInfo.DATA_PATH, 'cache', 'images');
const limit = 64 * 1024 * 1024;
const maxFile = 8 * 1024 * 1024;
function entries() {
  if (!existsSync(dir)) return [];
  if (!lstatSync(dir).isDirectory()) throw Error('缓存目录异常');
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /^[0-9a-f]{64}\.img$/.test(e.name))
    .map((e) => {
      const path = join(dir, e.name);
      const { size, mtimeMs } = lstatSync(path);
      return { path, size, mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
}
export function cacheSize() {
  return entries().reduce((n, e) => n + e.size, 0);
}
export function trimCache(clear = false) {
  let total = 0;
  for (const entry of entries()) {
    if (clear || total + entry.size > limit) unlinkSync(entry.path);
    else total += entry.size;
  }
}
const inflight = new Map<string, Promise<Buffer>>();
export function downloadImage(url: string) {
  const id = hash(url);
  const task = inflight.get(id);
  if (task) return task;
  const next = load(url, id).finally(() => inflight.delete(id));
  inflight.set(id, next);
  return next;
}
async function load(url: string, id: string) {
  const path = join(dir, id + '.img');
  try {
    const file = lstatSync(path);
    if (file.isFile() && file.size > 0 && file.size <= maxFile && Date.now() - file.mtimeMs < 86400000) {
      const bytes = readFileSync(path);
      utimesSync(path, new Date(), new Date());
      return bytes;
    }
    if (file.isFile()) unlinkSync(path);
  } catch {
    /* 缓存未命中 */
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
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
    trimCache();
  } catch {
    /* 缓存写入失败不影响展示 */
  }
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
    return join(pluginInfo.PUBLIC_PATH, 'cheese.png');
  }
}
