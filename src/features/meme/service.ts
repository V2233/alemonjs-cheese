import { catalogue, resolveMaterial } from '@src/infrastructure/materials/index';
import { randomUUID } from 'node:crypto';
import questions from '../../../public/apps/geng/geng.json' with { type: 'json' };
import { relative, sep } from 'node:path';
import { pluginInfo } from '@src/package';
import type { IGengItem } from './types';
import { db, getPlayer, savePlayer, ensureGroup, getGroup, saveGroup, updateGroupField } from './store';
import Cfg from '@src/app/config';
export const gengList: IGengItem[] = questions;
// 超时计时器（题目发出后 cd 秒内无人抢答则超时）
const timeoutCache: { [key: string]: NodeJS.Timeout } = Object.create(null);
// 冷却计时器（抢答后 interval 秒发下一题）
export const intervalCache: { [key: string]: NodeJS.Timeout } = Object.create(null);
// 同一张题图可以重复抽到，按钮使用单独的轮次标识。
const rounds = new Map<string, string>();
export const currentRound = (id: string) => rounds.get(id);
const degreesAtStart = new Map<string, number>();
export function questionDegree(id: string) {
  return degreesAtStart.get(id);
}
export const questionTs: { [key: string]: number } = Object.create(null);

// 当前群难度等级
export const qsDegree = (degree: number) => {
  switch (degree) {
    case 4:
      return '简单';
    case 6:
      return '一般';
    case 8:
      return '困难';
    case 12:
      return '地狱';
    default:
      return '一般';
  }
};

// 判断群内是否处于游戏进行中（questioning / answered）
export const isInGame = (guildId: string) => {
  if (!degreesAtStart.has(guildId)) return false;
  const g = getGroup(guildId);
  return !!g && (g.status === 'questioning' || g.status === 'answered');
};

// 洗牌算法
function shuffle<T>(array: Array<T>): Array<T> {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// 截取洗牌后的随机数组
function getRandomElements<T>(array: Array<T>, num: number): Array<T> {
  const shuffledArray = shuffle(array.slice());
  return shuffledArray.slice(0, num);
}

const opening = new Map<string, symbol>();
export const isOpening = (id: string) => opening.has(id);
export function clearTimers(id: string) {
  opening.delete(id);
  clearRound(id);
}

function clearRound(id: string) {
  clearTimeout(timeoutCache[id]);
  clearTimeout(intervalCache[id]);
  delete timeoutCache[id];
  delete intervalCache[id];
  delete questionTs[id];
  degreesAtStart.delete(id);
  rounds.delete(id);
}
export function disposeGames() {
  opening.clear();
  for (const id of new Set([...degreesAtStart.keys(), ...Object.keys(intervalCache)])) clearTimers(id);
}
function groupFor(id: string) {
  return ensureGroup(id, { degree: 6, cd: Cfg.getConfig('meme').timeout });
}
const degrees = { 简单: 4, 一般: 6, 困难: 8, 地狱: 12 };
export function setDifficulty(id: string, level: string) {
  if (!Object.hasOwn(degrees, level)) throw new Error('无效难度');
  groupFor(id);
  updateGroupField(id, 'degree', degrees[level]);
}
export async function startQuestion(id: string, onTimeout?: (degree: number) => void) {
  const token = Symbol();
  opening.set(id, token);
  try {
    const source = await catalogue('meme');
    if (opening.get(id) !== token) throw Error('题目已更新');
    for (const name of shuffle(source.names)) {
      const index = Number(name.slice(0, -4));
      if (!gengList[index]) continue;
      const picture = await resolveMaterial('meme', name, source);
      if (opening.get(id) !== token) throw Error('题目已更新');
      if (picture) return openRound(id, index, picture, onTimeout);
    }
    throw Error('暂无可用题图，请机器人主人发送「/奶酪修复素材 识梗」。');
  } finally {
    if (opening.get(id) === token) opening.delete(id);
  }
}

function openRound(
  id: string,
  index: number,
  picture: { path: string; bytes: Buffer },
  onTimeout?: (degree: number) => void
) {
  const group = groupFor(id);
  const correct = gengList[index];
  const options = getRandomElements(
    gengList.filter((item) => item.title !== correct.title),
    group.degree - 1
  );
  const mixedAns = shuffle([...options, correct]);
  const next = { ...group, status: 'questioning' as const, id: index, ans: mixedAns.indexOf(correct) };
  saveGroup(id, next);
  clearTimers(id);
  const round = randomUUID();
  rounds.set(id, round);
  degreesAtStart.set(id, group.degree);
  questionTs[id] = Date.now();
  timeoutCache[id] = setTimeout(() => {
    if (currentRound(id) !== round) return;
    clearRound(id);
    if (getGroup(id)?.status !== 'questioning') return;
    updateGroupField(id, 'status', 'idle');
    onTimeout?.(group.degree);
  }, group.cd * 1000);
  timeoutCache[id].unref();
  const imageUrl = relative(pluginInfo.PUBLIC_PATH, picture.path).split(sep).join('/');
  const mime = picture.bytes[0] === 255 ? 'jpeg' : 'png';
  const QsPic = 'data:image/' + mime + ';base64,' + picture.bytes.toString('base64');
  return { round, group: next, mixedAns, imageUrl, QsPic, bytes: picture.bytes };
}

export const questionPoints = (degree: number) => ({ 4: 1, 6: 2, 8: 3, 12: 4 })[degree] ?? 2;
export function submitAnswer(id: string, userId: string, answer: number) {
  const degree = questionDegree(id);
  if (!degree) return null;
  const group = getGroup(id);
  if (!group || group.status !== 'questioning' || !Number.isInteger(answer) || answer < 0 || answer >= degree)
    return null;
  const points = questionPoints(degree);
  const correct = group.ans === answer;
  const score = (getPlayer(id, userId)?.score ?? 0) + (correct ? points : 0);
  db.transaction(() => {
    updateGroupField(id, 'status', 'answered');
    savePlayer(id, userId, score);
  })();
  clearTimeout(timeoutCache[id]);
  delete timeoutCache[id];
  return { correct, score, points, answer: group.ans, item: gengList[group.id] };
}
