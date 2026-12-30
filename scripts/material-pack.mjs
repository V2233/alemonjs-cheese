// 从原图工作目录生成独立分支，不切换工作树，不把源码历史带入素材包。
import { execFileSync } from 'node:child_process';
import questions from '../public/apps/geng/geng.json' with { type: 'json' };
import manifests from '../public/materials.json' with { type: 'json' };
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { join } from 'node:path';
const [key, versionText, source] = process.argv.slice(2);
const version = Number(versionText);
const folder = { meme: 'geng/question', luck: 'luck/luckySign' }[key];
if (!['meme', 'luck'].includes(key) || !Number.isSafeInteger(version) || version < 1)
  throw Error('node scripts/material-pack.mjs meme|luck 版本 原图目录');
const dir = source || join('public/apps', folder);
const branch = 'materials-' + key;
const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8' }).trim();
const blob = (data) => git(['hash-object', '-w', '--stdin'], data);
const tree = (entries) => git(['mktree', '-z'], entries.join('\0') + '\0');
const files = {};
const entries = [];
const names = key === 'meme' ? questions.map((_, i) => i + '.png') : Object.keys(manifests.luck.files);
for (const name of names.sort()) {
  // 外部发布原图直接形成 Git blob，按实际入库字节校验，不应用换行或 LFS 过滤。
  const oid = git(['hash-object', '-w', '--no-filters', '--', join(dir, name)]);
  const bytes = execFileSync('git', ['cat-file', 'blob', oid], { maxBuffer: 8 * 1024 * 1024 });
  if (
    !(key === 'meme'
      ? ['png', 'jpeg'].includes((await sharp(bytes).metadata()).format)
      : bytes.toString('ascii', 0, 3) === 'GIF')
  )
    throw Error(name);
  files[name] = { size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  entries.push('100644 blob ' + oid + '\t' + name);
}
const json = JSON.stringify({ key, version, files }, null, 2) + '\n';
const root = tree([
  '040000 tree ' + tree(entries) + '\tfiles',
  '100644 blob ' + blob(json) + '\tmaterials.json',
]);
const ref = 'refs/heads/' + branch;
const parent = git(['for-each-ref', '--format=%(objectname)', ref]);
if (parent && JSON.parse(git(['show', ref + ':materials.json'])).version >= version)
  throw Error('版本必须递增');
const commit = git(['commit-tree', root, ...(parent ? ['-p', parent] : []), '-m', branch + ' v' + version]);
git(['update-ref', ref, commit, parent || '0'.repeat(40)]);
console.log(branch, commit, names.length, createHash('sha256').update(json).digest('hex'));
