import { useEventStore } from '@src/infrastructure/state/index';
import { todayLuck } from '@src/features/luck/service';
import { ensureUser, getGroupRank } from '@src/features/luck/store';
import { fortuneList } from '@src/features/luck/rules';
import LuckHandler from '@src/features/luck/handler';
import {
  array,
  dataQuery,
  emptyInput,
  numberSchema,
  record,
  requireGroup,
  strings,
  stringSchema,
} from '@src/expose/shared';

const luckSchema = record({
  ...strings('summary', 'sign', 'unsign', 'luckyStar', 'starColor'),
  stars: numberSchema,
  debris: numberSchema,
});

const historyItemSchema = record({
  id: numberSchema,
  ts: numberSchema,
  summary: stringSchema,
  stars: numberSchema,
});

export const luckActions = {
  start_luck: dataQuery(
    '发起今日运势（等同于用户发送“/今日运势”或“/运气”），会抽签并写库；返回今日运势结构化结果',
    emptyInput,
    luckSchema,
    async (_input, user) => {
      const { luck, debris } = todayLuck(user.userId);
      const starCount = luck.stars;

      return {
        summary: luck.summary,
        sign: luck.sign,
        unsign: luck.unsign,
        stars: starCount,
        luckyStar: LuckHandler.luckyStar(starCount),
        starColor: LuckHandler.starsColor(starCount),
        debris,
      };
    },
    'write'
  ),
  get_luck_history: dataQuery(
    '查询当前用户历史运势与平均星级',
    emptyInput,
    record({ list: array(historyItemSchema), averageStars: numberSchema }),
    async (_input, user) => {
      const u = ensureUser(user.userId);
      const list = u.list.map((item) => ({
        id: item.id,
        ts: item.ts,
        summary: fortuneList[item.id]?.summary ?? '',
        stars: fortuneList[item.id]?.stars ?? 0,
      }));
      const avg = list.length ? Math.round(list.reduce((s, i) => s + i.stars, 0) / list.length) : 0;
      return { list, averageStars: avg };
    }
  ),
  get_luck_rank: dataQuery(
    '查询当前群聊的运势财富榜（按命运碎片降序）',
    emptyInput,
    record({ list: array(record({ userId: stringSchema, debris: numberSchema })) }),
    async (_input, user) => {
      requireGroup(user);
      const ids = Object.keys((await useEventStore().getGroup())?.members ?? {});
      return { list: getGroupRank(ids) };
    }
  ),
};
