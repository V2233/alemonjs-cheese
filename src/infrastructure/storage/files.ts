import { createFileStore } from '@alemonjs/db';
import { getConfigValue } from 'alemonjs';
import { randomUUID } from 'node:crypto';
import { legacyFiles } from './legacy';
import { isAbsolute, join, normalize, resolve, sep } from 'node:path';
import { pluginInfo } from '@src/package';

const name = 'alemonjs-cheese';
type Settings = Record<string, { filesDir?: string }>;
function bind() {
  const cfg = getConfigValue<Settings>();
  // FileStore 不提供绝对路径。仅文件监听、渲染和受管目录操作需要与它对齐。
  const dir = (cfg?.db || cfg?.['@alemonjs/db'])?.filesDir || 'data/files';
  return { store: createFileStore(name), root: resolve(dir, name) };
}

let binding: ReturnType<typeof bind> | undefined;
export function storage() {
  return (binding ??= bind());
}
export function resetStorage() {
  binding = undefined;
}

// 默认使用同目录临时文件。受管素材的临时文件放在包外，避免中断后被当成用户文件。
export async function writeAtomic(
  path: string,
  data: string | Uint8Array,
  options: { expected?: string | null; tempPrefix?: string } = {}
) {
  const { store } = storage();
  const { expected, tempPrefix = path } = options;
  const tmp = tempPrefix + '.' + randomUUID() + '.tmp';
  try {
    await store.writeFile(tmp, data);
    // 在提交前复核快照，避免覆盖异步写入期间的手工编辑。
    if (expected !== undefined) {
      const current = (await store.exists(path)) ? await store.readFile(path, 'utf8') : null;
      if (current !== expected) throw Error(path + ' 已被修改，请重新加载后再试');
    }
    await store.rename(tmp, path);
  } catch (error) {
    await store.unlink(tmp).catch(() => {});
    throw error;
  }
}

// 旧版文件只在目标缺失时作为初始值，保留原件，不覆盖新版配置。
export async function initialText(path: string, fallback: string) {
  const { store } = storage();
  if (await store.exists(path)) return { text: await store.readFile(path, 'utf8'), fresh: false };
  const legacy = join(pluginInfo.DATA_PATH, path);
  try {
    return { text: (await legacyFiles.readFile(legacy)).toString('utf8'), fresh: true };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return { text: fallback, fresh: true };
  }
}

// 帮助页历史配置允许引用本地图片，先查 FileStore，再兼容旧目录。
export async function helpLogo(value: string) {
  if (!value || /^https?:/i.test(value) || isAbsolute(value)) return value;
  const path = normalize(value).split(sep).join('/');
  const { store, root } = storage();
  if (await store.exists(path)) return join(root, path);
  const old = join(pluginInfo.DATA_PATH, path);
  return (await legacyFiles.exists(old)) ? old : undefined;
}
