import { pageButtons, type Button } from '@src/infrastructure/platform/buttonLayout';
import { chatRankSize, rankPage, rankText } from '@src/shared/ranking';
/**
 * 今日运势改命版（SQLite 版）
 */

import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendAtImage, sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { sleep } from '@src/shared/utils/index';
import Cfg from '@src/app/config';
import { drawLuck, changeTodayLuck, betterFortunes } from '@src/features/luck/service';
import { ResultCode, useEvent, useMention } from 'alemonjs';
import { readFileSync } from 'fs';

import { resolveMaterial } from '@src/infrastructure/materials/index';
import { getGlobalEventStore, useEventStore } from '@src/infrastructure/state/index';
import { ensureUser, getGroupRank, getUser, resetAllTested } from '@src/features/luck/store';
import { fortuneList, lots } from '@src/features/luck/rules';
import LuckHandler from '@src/features/luck/handler';

const gifts: Button[] = [
  ['祝福@', '祝福', 'input'],
  ['诅咒@', '诅咒', 'input'],
];
const overview: Button[] = [
  ['今日运势', '今日运势'],
  ['财富榜', '运势财富榜'],
];
export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });
  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    if (event.current.IsPrivate) {
      await sendAtText('请在群聊发送！');
      return;
    }

    // 手动刷新
    if (/^(\/|#)?刷新运势$/.test(event.current.MessageText) && event.current.IsMaster) {
      resetAllTested();
      await sendAtText('刷新成功！');
      next();
      return;
    }

    // ============ 运势财富榜 ============
    if (/^(\/|#)?运势财富榜(.*)/.test(event.current.MessageText)) {
      if (!event.current.GuildId) {
        await sendAtText('仅在群聊可用！');
        return;
      }

      if (!getGlobalEventStore()) {
        await sendAtText('群成员服务暂不可用，请稍后重试。', { buttons: [[['奶酪帮助', '奶酪帮助']]] });
        return;
      }
      const store = useEventStore();
      const group = await store.getGroup();
      const members = group?.members || {};
      const groupUserIds = Object.keys(members);
      const rankRows = getGroupRank(groupUserIds);

      const groupPlayers = rankRows.map((row) => {
        const user = getUser(row.userId)!; // 已在 user 表中，必然存在
        let starCount: number;
        if (user.isTested) {
          starCount = fortuneList[user.list.at(-1)?.id ?? -1]?.stars || 0;
        } else {
          const hisStars = user.list.reduce((prev, cur) => prev + (fortuneList[cur.id]?.stars || 0), 0);
          starCount = user.list.length ? Math.round(hisStars / user.list.length) : 0;
        }
        return {
          avatar: members[row.userId]?.avatar,
          playerId: row.userId,
          debris: user.debris,
          nick: members[row.userId]?.username || row.userId,
          isTested: user.isTested,
          luckyStar: LuckHandler.luckyStar(starCount),
          luckColor: LuckHandler.starsColor(starCount),
        };
      });

      const requested = Number(event.current.MessageText.match(/运势财富榜\s*(\d+)/)?.[1] ?? 0);
      const result = rankPage(groupPlayers, event.current.UserId, requested, chatRankSize);
      if ('error' in result) {
        await sendAtText(result.error, {
          buttons: [
            [
              ['第一页', '运势财富榜1'],
              ['我的排名', '运势财富榜'],
            ],
          ],
        });
        return;
      }
      const data1 = result.data;
      const { currentPage, sliceNum, playerSum, list } = data1;
      await sendCard({
        image: Pictures('luckRank', { data: data1 }),
        fallback: rankText(
          '运势财富榜',
          currentPage,
          sliceNum,
          list.map((r) => `${r.nick || r.playerId} · ${r.debris} 碎片`)
        ),
        buttons: [
          pageButtons('运势财富榜', currentPage, Math.ceil(playerSum / sliceNum)),
          [
            ['今日运势', '今日运势'],
            ['历史运势', '历史运势'],
          ],
        ],
      });
      return;
    }

    // ============ At 人解析 ============
    const [mention] = useMention(event.current);
    const botSelf = await mention.findOne({ IsBot: false });
    const atUser = botSelf.code == ResultCode.Ok ? botSelf.data : null;
    const strUser = atUser?.UserId || event.current.UserId;

    const cfg = Cfg.getConfig('theme');
    const bgUrl = cfg.bgurl;

    // 确保用户存在（不再需要手动 init）
    const user = ensureUser(strUser);

    const luckHandler = new LuckHandler(strUser);

    // ============ 今日运势 ============
    if (/^(\/|#)?(今日运势|运气|祝福|诅咒|逆天改命)$/.test(event.current.MessageText)) {
      let luckList = fortuneList;

      const last = user.list.at(-1);
      if (
        last &&
        !fortuneList[last.id] &&
        (user.isTested || /逆天改命/.test(event.current.MessageText)) &&
        !/祝福|诅咒/.test(event.current.MessageText)
      ) {
        await sendAtText('最近一次签号已失效，请联系机器人主人检查运势数据。', { buttons: [overview] });
        return;
      }
      // 逆天改命
      if (/逆天改命/.test(event.current.MessageText)) {
        if (!user.list.length) {
          await sendAtText('你还没看今天的运势呢，改什么命啊o(≧▽≦o)', {
            buttons: [overview],
          });
          return;
        }
        if (atUser) {
          await sendAtText('哼~你还想帮别人改命？', {
            buttons: [[['逆天改命', '逆天改命', 'input']]],
          });
          return;
        }
        if (fortuneList[user.list.at(-1)!.id].stars >= 7) {
          await sendAtText(
            '不用改命啦，至尊无敌运气王，发起【/祝福@群友】或【/诅咒@群友】展示您的运势权能吧！\n',
            {
              buttons: [gifts],
            }
          );
          return;
        }
        if (user.debris < 7) {
          await sendAtText(`你现在只有${user.debris}个碎片哦~集满7个碎片再来吧！`);
          return;
        }
        luckList = betterFortunes(fortuneList[user.list.at(-1)!.id].stars);
        user.debris -= 7;
      }

      const effect = event.current.MessageText.includes('祝福')
        ? '祝福'
        : event.current.MessageText.includes('诅咒')
          ? '诅咒'
          : null;
      if (effect) {
        const self = ensureUser(event.current.UserId);
        if (!(effect === '祝福' ? self.blessNums : self.curseNums)) {
          await sendAtText(
            effect === '祝福'
              ? '你还剩余祝福次数 0 ，成为 至尊无敌运气王 才可以获得祝福他人的机会哦~'
              : '你还剩余诅咒次数 0 ，成为 至尊无敌非酋王 才可以获得诅咒他人的机会哦~'
          );
          return;
        }
        if (!atUser || !changeTodayLuck(self, user, effect)) {
          const tip = !atUser
            ? `你要${effect}谁啊笨蛋！`
            : atUser.UserId === self.userId
              ? effect === '祝福'
                ? '不能祝福自己哦~'
                : '您确定要诅咒自己吗？'
              : `对方今天没测过运势，您${effect}不了捏~`;
          await sendAtText(tip, {
            buttons: [gifts, overview],
          });
          return;
        }
      }

      const { luck, addDebris } = drawLuck(user, luckList, /逆天改命/.test(event.current.MessageText));
      const fortuneSummary = luck.summary;
      const starCount = luck.stars;
      const signText = luck.sign;
      const unSignText = luck.unsign;

      const luckyData = luckHandler.luckySummary(starCount, lots);
      const starcolor = luckHandler.starsColor(starCount);
      const avator = (atUser ? atUser.UserAvatar : event.current.UserAvatar) || '';

      const fortuneData = {
        fortuneSummary,
        luckyStar: luckHandler.luckyStar(starCount),
        signText,
        unSignText,
        starcolor,
        starCount,
        avator,
        bgUrl,
      };

      let mixText: string;
      if (starCount == 7) {
        const { blessNums, curseNums } = user;
        if ((blessNums && blessNums > 0) || (curseNums && curseNums > 0)) {
          mixText = `恭喜你成为了至尊无敌运气王！将笼罩在命运之神欢愉的曙光下！\n你有 ${blessNums || 0} 次祝福别人和 ${curseNums || 0} 次诅咒别人命途的权利，请使用【/祝福@群友】或【/诅咒@群友】施展您的运势权能吧！`;
        } else {
          mixText = `恭喜你成为了至尊无敌运气王，您已经施展了足以威慑众生的运势权能！`;
        }
      } else if (starCount == 0) {
        const curseNums = user.curseNums;
        if (curseNums && curseNums > 0) {
          mixText = `嘤嘤嘤~你是大凶捏，命运之神没有眷顾你，但是这种好运气怎么能独享！\n你有 ${curseNums} 次诅咒别人的机会，发送【/诅咒@群友】照顾你的好友吧~`;
        } else {
          mixText = `嘤嘤嘤~你是大凶捏，命运之神没有眷顾你~`;
        }
      } else {
        if (user.isTested) {
          if (/逆天改命/.test(event.current.MessageText)) {
            mixText = `恭喜改命成功，消耗了7个命运碎片，并获得了 ${addDebris} 个补充碎片！\n注意: 改命仅能保证比上一次的运势高，如果上一次运势为吉则改命后必成运气王！\n据说运气王拥有操纵他人运势的能力...`;
            const animation = resolveMaterial('luck', luckyData.luckyCharm + '.gif');
            if (animation) {
              try {
                await sendAtImage(readFileSync(animation));
                await sleep(15000);
              } catch {
                logger.warn('[cheese] 运势动画不可用，继续发送结果');
              }
            }
          } else {
            mixText = `你已经获得了命运碎片~集满7个就可以逆天改命啦！`;
          }
        } else {
          mixText = `恭喜你获得了${addDebris}个命运碎片哦~集满7个就可以逆天改命啦！`;
        }
      }

      if (/诅咒/.test(event.current.MessageText)) {
        mixText = `您成功诅咒了他，他将被您的非凡运势所震慑！`;
      }
      if (/祝福/.test(event.current.MessageText)) {
        mixText = `您成功祝福了他，他将继承您博大的胸襟！`;
      }

      const data = {
        ...fortuneData,
        name: (atUser || event.current).UserName || strUser,
        debris: user.debris,
        luckData: luckyData,
        tip: `${mixText}当前剩余：${user.debris} 个命运碎片`,
      };

      await sendCard({
        image: Pictures('todayLuck', { data }),
        caption: data.tip,
        fallback: [fortuneSummary, fortuneData.luckyStar, signText, unSignText, data.tip].join('\n'),
        buttons: [
          [
            ['历史运势', '历史运势'],
            ['财富榜', '运势财富榜'],
          ],
          gifts,
          [
            ['逆天改命', '逆天改命', 'input'],
            ['今日运势', '今日运势'],
          ],
        ],
      });
    }

    // ============ 历史运势 ============
    if (/历史运势/.test(event.current.MessageText)) {
      if (!user.list.length) {
        await sendAtText('你还没有运势记录哦~发送【/今日运势】试试吧！', { buttons: [overview] });
        return;
      }

      const records = user.list.filter(({ id }) => fortuneList[id]).slice(-7);
      if (!records.length) {
        await sendAtText('暂无有效签运记录，请联系机器人主人检查运势数据。', { buttons: [overview] });
        return;
      }
      const hisStars = records.reduce((acc, item) => acc + fortuneList[item.id].stars, 0);
      const starCount = Math.round(hisStars / records.length);
      const starcolor = luckHandler.starsColor(starCount);
      const fortuneSummary = '平均等级：' + luckHandler.luckySummary(starCount, lots).fortuneSummary;

      const fortuneData = {
        fortuneSummary,
        luckyStar: luckHandler.luckyStar(starCount),
        starCount,
        starcolor,
        avator: (atUser ? atUser.UserAvatar : event.current.UserAvatar) || '',
        bgUrl,
      };

      await sendCard({
        image: Pictures('luckHistory', {
          data: {
            ...fortuneData,
            name: (atUser || event.current).UserName || strUser,
            playerData: records,
            fortuneList,
          },
        }),
        fallback: [
          fortuneSummary,
          ...records.map((r) => luckHandler.luckyStar(fortuneList[r.id].stars)),
        ].join('\n'),
        buttons: [overview],
      });
      return;
    }
  });
};
