import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pluginInfo } from '@src/package';
import type { IGengItem } from './types';
import { db, getPlayer, savePlayer, ensureGroup, getGroup, saveGroup, updateGroupField } from './store';
import Cfg from '@src/app/config';
export const gengList: IGengItem[] =
  JSON.parse(readFileSync(join(pluginInfo.PUBLIC_PATH, 'apps', 'geng', 'geng.json'), 'utf8')) || [];

// 超时计时器（题目发出后 cd 秒内无人抢答则超时）
const timeoutCache: { [key: string]: NodeJS.Timeout } = Object.create(null);
// 冷却计时器（抢答后 interval 秒发下一题）
export const intervalCache: { [key: string]: NodeJS.Timeout } = Object.create(null);
// 本题发出时间戳，用于计算剩余秒数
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

export function clearTimers(id: string) {
  clearTimeout(timeoutCache[id]);
  clearTimeout(intervalCache[id]);
  delete timeoutCache[id];
  delete intervalCache[id];
  delete questionTs[id];
  degreesAtStart.delete(id);
}
export function disposeGames() {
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
export function startQuestion(id: string, onTimeout?: () => void) {
  const group = groupFor(id);
  const index = Math.floor(Math.random() * gengList.length);
  const correct = gengList[index];
  const options = getRandomElements(
    gengList.filter((item) => item.title !== correct.title),
    group.degree - 1
  );
  const mixedAns = shuffle([...options, correct]);
  const next = { ...group, status: 'questioning' as const, id: index, ans: mixedAns.indexOf(correct) };
  saveGroup(id, next);
  clearTimers(id);
  degreesAtStart.set(id, group.degree);
  questionTs[id] = Date.now();
  timeoutCache[id] = setTimeout(() => {
    clearTimers(id);
    if (getGroup(id)?.status !== 'questioning') return;
    updateGroupField(id, 'status', 'idle');
    onTimeout?.();
  }, group.cd * 1000);
  timeoutCache[id].unref();
  const imageUrl = 'apps/geng/question/' + index + '.png';
  return { group: next, mixedAns, imageUrl, QsPic: join(pluginInfo.PUBLIC_PATH, imageUrl) };
}

export function submitAnswer(id: string, userId: string, answer: number) {
  const degree = questionDegree(id);
  if (!degree) return null;
  const group = getGroup(id);
  if (!group || group.status !== 'questioning' || !Number.isInteger(answer) || answer < 0 || answer >= degree)
    return null;
  const points = { 4: 1, 6: 2, 8: 3, 12: 4 }[degree] ?? 2;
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
