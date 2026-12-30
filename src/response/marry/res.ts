import { pageButtons } from '@src/infrastructure/platform/buttonLayout';
import { chatRankSize, rankText } from '@src/shared/ranking';
import { matchPartner } from '@src/features/marry/service/match';
/**
 * 娶群友（SQLite 重构版）
 */

import { useUserAvatar } from '@src/infrastructure/platform/bot';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { getGlobalEventStore, useEventStore } from '@src/infrastructure/state/index';

import Cfg from '@src/app/config';
import { ResultCode, useEvent, useMention } from 'alemonjs';

import { applyFavor, FavorResult } from '@src/features/marry/service/favor';
import {
  createMarriage,
  divorce,
  findMarriageByUser,
  hasMarriage,
  stealMarriage,
} from '@src/features/marry/service/marriage';
import { getRankPage } from '@src/features/marry/service/rank';
import { singleButtons, pairedButtons, favorButtons } from '@src/features/marry/ui/tips';
import { getPartner } from '@src/features/marry/utils/pair';

const sliceNum = chatRankSize;

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });
  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    if (!event.current.GuildId) {
      await sendAtText('仅在群聊可用！', { buttons: [[['群友帮助', '/奶酪帮助 群友']]] });
      return;
    }

    if (!getGlobalEventStore()) {
      await sendAtText('群成员服务暂不可用，请稍后重试。', { buttons: [[['奶酪帮助', '奶酪帮助']]] });
      return;
    }
    const store = useEventStore();
    const group = await store.getGroup();
    const marriageButtons = findMarriageByUser(event.current.UserId) ? pairedButtons : singleButtons;

    const replyWithPartner = async (partnerId: string, kind?: 'match' | 'steal') => {
      const marriage = findMarriageByUser(event.current.UserId);
      const me = group?.members?.[event.current.UserId];
      const member = group?.members?.[partnerId];
      const other = member?.avatar
        ? member
        : await Promise.resolve()
            .then(() => store.findMember?.({ GuildId: event.current.GuildId, UserId: partnerId }))
            .catch(() => undefined);
      await sendCard({
        image: marriage
          ? Pictures('couple', {
              data: {
                kind: kind ? 'new' : undefined,
                people: [
                  {
                    name: me?.username || event.current.UserName || event.current.UserId,
                    avatar: me?.avatar || event.current.UserAvatar,
                  },
                  {
                    name: other?.username || member?.username || partnerId,
                    avatar: other?.avatar || useUserAvatar(partnerId),
                  },
                ],
                favor: marriage.favor,
                createdAt: marriage.createdAt,
              },
            })
          : undefined,
        fallback: `伴侣：${other?.username || member?.username || partnerId}\n亲密值：${marriage?.favor.toFixed(2) ?? '未知'}\n`,
        buttons: favorButtons(/嫁/.test(event.current.MessageText) ? '老公' : '老婆'),
        md: kind
          ? (md) =>
              md
                .addText(kind === 'match' ? '恭喜你和 ' : '你成功抢到了 ')
                .addMention(partnerId)
                .addText(kind === 'match' ? ' 喜结良缘！' : '！')
          : undefined,
      });
    };

    // ============ @ 人解析 ============
    const [mention] = useMention(event.current);
    const botSelf = await mention.findOne({ IsBot: false });
    const atUser = botSelf.code == ResultCode.Ok ? botSelf.data : null;
    const atId = atUser?.UserId;

    // ============ 亲密排行 ============
    if (/亲密排行/.test(event.current.MessageText)) {
      const memberMap = group?.members || {};
      const allUsers = await store.getUsers();
      const mergedMap = { ...allUsers, ...memberMap };

      // 计算页码：显式给了数字就用数字，否则传 0 表示「定位到我」
      const pageMatch = event.current.MessageText.match(/亲密排行\s*(\d+)/);
      const requestPage = pageMatch ? Number(pageMatch[1]) || 1 : 0;

      const { list, rowIndexInPage, currentPage, pageSum, mine, myRank, playerSum } = getRankPage(
        requestPage,
        sliceNum,
        mergedMap,
        event.current.UserId
      );

      // 越界提示
      if (pageMatch && Number(pageMatch[1]) > pageSum) {
        await sendAtText(`超过页数啦，当前共 ${pageSum} 页哦~`, {
          buttons: [
            [
              ['第一页', '亲密排行1'],
              ['我的排名', '亲密排行'],
            ],
            ...marriageButtons,
          ],
        });
        return;
      }

      const data1 = {
        list,
        currentUserId: rowIndexInPage, // ← 传给模板的仍然是这个名字（兼容旧模板）
        currentPage,
        sliceNum,
        loverSum: list.length,
        mine,
        myRank,
        playerSum,
      };

      await sendCard({
        image: Pictures('loverRank', { data: { ...data1, pageSum } }),
        fallback: rankText(
          '亲密排行',
          currentPage,
          sliceNum,
          list.map((l) => `${l.nickA || l.spouseA} × ${l.nickB || l.spouseB} · ${l.favor}`)
        ),
        buttons: [
          pageButtons('亲密排行', currentPage, pageSum),
          [
            ['我对象呢', '我对象呢'],
            ['帮助', '奶酪帮助'],
          ],
        ],
      });
      return;
    }

    // ============ 我对象呢 ============
    if (/我对象呢/.test(event.current.MessageText)) {
      const marriage = findMarriageByUser(event.current.UserId);
      if (!marriage) {
        await sendAtText(`醒醒吧，你还没对象呢！`, { buttons: marriageButtons });
        return;
      }
      const partner = getPartner(marriage, event.current.UserId);
      if (!group?.members[partner]) {
        await sendAtText(`你的对象不在本群。\n发送 /闹离婚 可查看协议。\n确认离婚后，亲密值会清零。`, {
          buttons: marriageButtons,
        });
        return;
      }
      await replyWithPartner(partner);
      return;
    }

    // ============ 强娶 ============
    if (/强(娶|嫁)/.test(event.current.MessageText)) {
      if (!atId) {
        await sendAtText(`还没选中群友哦。\n发送 /强娶 或 /强嫁 时，请 @群友。`, {
          buttons: marriageButtons,
        });
        return;
      }
      if (event.current.UserId === atId) {
        await sendAtText(`你个自恋狂，是想自己和自己结婚吗？真够离谱的~`, { buttons: marriageButtons });
        return;
      }
      if (!(await store.findMember({ UserId: atId }))) {
        await sendAtText(`对方未使用本机器人，不能强娶捏~`, { buttons: marriageButtons });
        return;
      }

      const myMarriage = findMarriageByUser(event.current.UserId);
      if (myMarriage) {
        const partner = getPartner(myMarriage, event.current.UserId);
        await replyWithPartner(partner);
        return;
      }

      if (hasMarriage(atId)) {
        await sendAtText(`她今天已经被娶走了，你想干嘛呢~`, { buttons: marriageButtons });
        return;
      }

      createMarriage(event.current.UserId, atId);
      await replyWithPartner(atId, 'match');
      return;
    }

    // ============ 抢群友 ============
    if (/抢群友/.test(event.current.MessageText)) {
      if (!atId) {
        await sendAtText(`还没选中群友哦。\n发送 /抢群友 时，请 @群友。`, { buttons: marriageButtons });
        return;
      }
      if (!(await store.findMember({ UserId: atId }))) {
        await sendAtText(`对方未使用本机器人，不能抢捏~`, { buttons: marriageButtons });
        return;
      }

      if (hasMarriage(event.current.UserId)) {
        await sendAtText(`你已经有对象啦！\n发送 /我对象呢 查看你们的关系。`, {
          buttons: marriageButtons,
        });
        return;
      }

      const targetMarriage = findMarriageByUser(atId);
      if (!targetMarriage) {
        await sendAtText(`她还没有对象呢，你直接强娶就好了呀~`, { buttons: marriageButtons });
        return;
      }

      // 抢婚成功概率：50 - favor/2，favor>=100 时固定 0%
      const successRate = targetMarriage.favor >= 100 ? 0 : Math.max(0, 50 - targetMarriage.favor * 0.5);

      const roll = Math.random() * 100;
      if (roll >= successRate) {
        await sendAtText(
          `这次没抢到哦！\n对方亲密值：${targetMarriage.favor.toFixed(2)}\n本次成功率：${successRate.toFixed(2)}%`,
          { buttons: marriageButtons }
        );
        return;
      }

      stealMarriage(event.current.UserId, atId, targetMarriage.marriageId);
      await replyWithPartner(atId, 'steal');
      return;
    }

    // ============ 闹离婚 / 确认离婚 ============
    if (/闹离婚/.test(event.current.MessageText)) {
      const marriage = findMarriageByUser(event.current.UserId);
      if (!marriage) {
        await sendAtText(`醒醒吧，你连对象都没有，跟锤子离婚呢~`, { buttons: marriageButtons });
        return;
      }
      const a = group?.members[marriage.spouseA];
      const b = group?.members[marriage.spouseB];
      const data = {
        a: a?.username || marriage.spouseA,
        b: b?.username || marriage.spouseB,
        favor: marriage.favor.toFixed(2),
      };
      const agreement = [
        '【离婚协议书】',
        '甲方：' + data.a,
        '乙方：' + data.b,
        '当前亲密值：' + data.favor,
        '',
        '确认后将解除关系，亲密值清零。',
        '如要继续，请发送 /确认离婚',
      ].join('\n');

      await sendCard({
        image: Pictures('agreement', { data }),
        fallback: agreement,
        buttons: [
          [
            ['确认离婚', '/确认离婚', 'input'],
            ['我对象呢', '/我对象呢'],
          ],
        ],
      });
      return;
    }

    if (/确认离婚/.test(event.current.MessageText)) {
      const result = divorce(event.current.UserId);
      if (!result) {
        await sendAtText(`醒醒吧，你连对象都没有，跟锤子离婚呢~`, { buttons: marriageButtons });
        return;
      }
      const people = [result.spouseA, result.spouseB].map((id) => ({
        name: group?.members?.[id]?.username || id,
        avatar: group?.members?.[id]?.avatar,
      }));
      const caption = '山水有相逢，愿彼此往后都好。';
      await sendCard({
        image: Pictures('couple', {
          data: {
            kind: 'farewell',
            people,
            createdAt: result.createdAt,
            endedAt: Date.now(),
            favor: result.favor,
          },
        }),
        caption,
        fallback: `关系已解除：${people.map((p) => p.name).join(' × ')}\n最终亲密值：${result.favor.toFixed(2)}\n${caption}`,
        buttons: [
          [
            ['娶群友', '/娶群友', 'input'],
            ['嫁群友', '/嫁群友', 'input'],
          ],
          [['亲密排行', '/亲密排行']],
        ],
      });
      return;
    }

    // ============ 娶群友 / 嫁群友 ============
    if (/(娶|嫁)群友/.test(event.current.MessageText)) {
      const { status, partner: picked } = matchPartner(
        event.current.UserId,
        Object.keys(group?.members || {}),
        /娶群友/.test(event.current.MessageText)
      );
      if (status === 'existing') {
        const partner = picked;
        await replyWithPartner(partner);
        return;
      }

      if (status === 'empty') {
        await sendAtText(`群里已经没有单身的人啦，你今天是单身贵族哦~`, {
          buttons: marriageButtons,
        });
        return;
      }

      await replyWithPartner(picked, 'match');
      return;
    }

    // ============ 亲密度操作 ============
    const favorMatch = event.current.MessageText.match(/(老婆|老公)(亲亲|羞羞|打你|做饭|买买)/);
    if (favorMatch) {
      const actionMap: Record<string, 'kiss' | 'shy' | 'shopping' | 'cook' | 'hit'> = {
        亲亲: 'kiss',
        羞羞: 'shy',
        买买: 'shopping',
        做饭: 'cook',
        打你: 'hit',
      };
      const action = actionMap[favorMatch[2]];

      const marriage = findMarriageByUser(event.current.UserId);
      if (!marriage) {
        await sendAtText(`你还没对象呢！\n先试试 /娶群友 或 /嫁群友 吧。`, { buttons: marriageButtons });
        return;
      }
      const partner = getPartner(marriage, event.current.UserId);

      let result: FavorResult | null;
      try {
        result = applyFavor(event.current.UserId, action);
      } catch (e: any) {
        if (e.message === 'IN_CD') {
          await sendAtText(
            `还要等 ${e.left} 秒才能再次互动。\n基础冷却 20 秒，最长 2 分钟。\n亲密值越高，等待时间可能越长。`,
            {
              buttons: [
                [
                  ['我对象呢', '/我对象呢'],
                  ['亲密排行', '/亲密排行'],
                ],
              ],
            }
          );
          return;
        }
        throw e;
      }

      if (!result) {
        await sendAtText(`你还没对象呢！\n先试试 /娶群友 或 /嫁群友 吧。`, { buttons: marriageButtons });
        return;
      }

      const change = action === 'hit' ? '清零' : (result.delta > 0 ? '+' : '') + result.delta.toFixed(2);
      const favor = result.favor.toFixed(2);
      const milestone = Cfg.getConfig('theme').favor_milestones !== false && result.milestone;
      const buttons = favorButtons(favorMatch[1]);
      if (!milestone) {
        const actions = {
          kiss: '你轻轻亲了',
          shy: '你悄悄靠近了',
          shopping: '你为对方清空了购物车，',
          cook: '你把刚做好的饭端给了',
          hit: '你敲了敲',
        };
        await sendAtText('', {
          buttons,
          md: (md) =>
            md
              .addText(actions[action] + ' ')
              .addMention(partner)
              .addNewline()
              .addText(`亲密值 ${change} · 当前 ${favor}\n${result.cdSeconds} 秒后可再次互动`),
        });
        return;
      }
      const names = [
        event.current.UserName || event.current.UserId,
        group?.members?.[partner]?.username || partner,
      ].join(' × ');
      await sendCard({
        image: Pictures('favor', { data: { change, favor, seconds: result.cdSeconds, milestone, names } }),
        fallback: `${milestone}\n亲密值变化：${change}\n当前亲密值：${favor}\n本次冷却 ${result.cdSeconds} 秒\n`,
        buttons,
        md: (fmd) => fmd.addText(favorMatch[2] + ' · ').addMention(partner),
      });
      return;
    }
  });
};
