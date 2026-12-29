import { addHistory, db, ensureUser, replaceLastHistory, saveUser, type LuckUser } from './store';
import { fortuneList } from './rules';

// 同一事务提交当日状态、碎片与历史，两个入口共用每日限制。
export function drawLuck(user: LuckUser, candidates = fortuneList, reroll = false) {
  const previous = user.list.at(-1);
  const fresh = !user.isTested || !previous;
  const luck =
    fresh || reroll ? candidates[Math.floor(Math.random() * candidates.length)] : fortuneList[previous.id];
  let addDebris = 0;
  if (fresh || reroll) {
    if (luck.stars === 0 || luck.stars === 7) user.curseNums = 1;
    else addDebris = 7 - luck.stars;
    if (luck.stars === 7) user.blessNums = 1;
    user.debris += addDebris;
  }
  const ts = Date.now();
  db.transaction(() => {
    if (fresh) addHistory(user.userId, luck.id, ts, 7);
    else replaceLastHistory(user.userId, luck.id, ts);
    saveUser({ ...user, isTested: true });
  })();
  return { luck, addDebris };
}
export function todayLuck(id: string) {
  const user = ensureUser(id);
  return { ...drawLuck(user), debris: user.debris };
}

export function betterFortunes(stars: number) {
  return fortuneList.filter((item) => item.stars > (stars < 5 ? stars : 6));
}

export function changeTodayLuck(actor: LuckUser, target: LuckUser, kind: '祝福' | '诅咒') {
  const count = kind === '祝福' ? 'blessNums' : 'curseNums';
  if (!actor[count] || actor.userId === target.userId || !target.isTested || !target.list.length)
    return false;
  const options = fortuneList.filter((item) => item.stars === (kind === '祝福' ? 7 : 0));
  const luck = options[Math.floor(Math.random() * options.length)];
  const ts = Date.now();
  db.transaction(() => {
    saveUser({ ...actor, [count]: actor[count] - 1 });
    replaceLastHistory(target.userId, luck.id, ts);
  })();
  actor[count]--;
  target.list[target.list.length - 1] = { id: luck.id, ts };
  return true;
}
