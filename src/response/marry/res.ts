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

import { type FormatMarkDown, ResultCode, useEvent, useMention } from 'alemonjs';

import { applyFavor, FavorResult } from '@src/features/marry/service/favor';
import {
  createMarriage,
  divorce,
  findMarriageByUser,
  hasMarriage,
  stealMarriage,
} from '@src/features/marry/service/marriage';
import { getRankPage } from '@src/features/marry/service/rank';
import { marriageButtons, favorButtons, withFavorTip } from '@src/features/marry/ui/tips';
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
      await sendAtText('仅在群聊可用！');
      return;
    }

    if (!getGlobalEventStore()) {
      await sendAtText('群成员服务暂不可用，请稍后重试。', { buttons: [[['奶酪帮助', '奶酪帮助']]] });
      return;
    }
    const store = useEventStore();
    const group = await store.getGroup();

    const replyWithPartner = async (partnerId: string, buildFmd: (fmd: FormatMarkDown) => FormatMarkDown) => {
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
        fallback: '',
        buttons: marriageButtons,
        md: buildFmd,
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
        await sendAtText(`\n醒醒吧，你还没对象呢！`, { buttons: marriageButtons });
        return;
      }
      const partner = getPartner(marriage, event.current.UserId);
      if (!group?.members[partner]) {
        await sendAtText(
          `\n你的对象不在本群哦，可发送【/闹离婚】后重新绑定！\n注意：离婚后你和她将分走一半共同财产`,
          { buttons: marriageButtons }
        );
        return;
      }
      await replyWithPartner(partner, (fmd) =>
        fmd.addText(`\n你今天的老婆/老公是 `).addMention(partner).addText(`\n看好ta哦，别让ta被抢走了~`)
      );
      return;
    }

    // ============ 强娶 ============
    if (/强(娶|嫁)/.test(event.current.MessageText)) {
      if (!atId) {
        await sendAtText(`\n真可惜，娶老婆失败了，嘤嘤嘤，要@群友再发送哦~`, { buttons: marriageButtons });
        return;
      }
      if (event.current.UserId === atId) {
        await sendAtText(`\n你个自恋狂，是想自己和自己结婚吗？真够离谱的~`, { buttons: marriageButtons });
        return;
      }
      if (!(await store.findMember({ UserId: atId }))) {
        await sendAtText(`\n对方未使用本机器人，不能强娶捏~`, { buttons: marriageButtons });
        return;
      }

      const myMarriage = findMarriageByUser(event.current.UserId);
      if (myMarriage) {
        const partner = getPartner(myMarriage, event.current.UserId);
        await replyWithPartner(partner, (fmd) =>
          fmd.addText(`\n你今天已经有对象啦 `).addMention(partner).addText(`\n别三心二意了！`)
        );
        return;
      }

      if (hasMarriage(atId)) {
        await sendAtText(`\n她今天已经被娶走了，你想干嘛呢~`, { buttons: marriageButtons });
        return;
      }

      createMarriage(event.current.UserId, atId);
      await replyWithPartner(atId, (fmd) =>
        fmd.addText(`\n你今天的老婆是 `).addMention(atId).addText(`\n看好她哦，别让她被抢走了。`)
      );
      return;
    }

    // ============ 抢群友 ============
    if (/抢群友/.test(event.current.MessageText)) {
      if (!atId) {
        await sendAtText(`\n你想抢空气吗？要@群友再发送哦~`, { buttons: marriageButtons });
        return;
      }
      if (!(await store.findMember({ UserId: atId }))) {
        await sendAtText(`\n对方未使用本机器人，不能抢捏~`, { buttons: marriageButtons });
        return;
      }

      if (hasMarriage(event.current.UserId)) {
        await sendAtText(`你都已经有对象了，还想抢呢？搞啥呢这是，三妻四妾是吧？爬！`, {
          buttons: marriageButtons,
        });
        return;
      }

      const targetMarriage = findMarriageByUser(atId);
      if (!targetMarriage) {
        await sendAtText(`\n她还没有对象呢，你直接强娶就好了呀~`, { buttons: marriageButtons });
        return;
      }

      // 抢婚成功概率：50 - favor/2，favor>=100 时固定 0%
      const successRate = targetMarriage.favor >= 100 ? 0 : Math.max(0, 50 - targetMarriage.favor * 0.5);

      const roll = Math.random() * 100;
      if (roll >= successRate) {
        await sendAtText(
          `\n没抢到哦，你要抢的对象当前亲密值为${targetMarriage.favor?.toFixed(2)}，抢到成功概率为 ${successRate.toFixed(2)}%！`,
          { buttons: marriageButtons }
        );
        return;
      }

      stealMarriage(event.current.UserId, atId, targetMarriage.marriageId);
      await replyWithPartner(atId, (fmd) =>
        fmd.addText(`\n你成功的抢到了她 `).addMention(atId).addText(` 运气不错嘛~`)
      );
      return;
    }

    // ============ 闹离婚 / 确认离婚 ============
    if (/闹离婚/.test(event.current.MessageText)) {
      const marriage = findMarriageByUser(event.current.UserId);
      if (!marriage) {
        await sendAtText(`\n醒醒吧，你连对象都没有，跟锤子离婚呢~`, { buttons: marriageButtons });
        return;
      }
      const a = group?.members[marriage.spouseA];
      const b = group?.members[marriage.spouseB];
      const agreement =
        `【离婚协议书】\n` +
        `甲方：${a?.username}\n` +
        `乙方：${b?.username}\n` +
        `双方于 ${new Date()} 离婚：\n` +
        `一、双方自愿离婚。\n` +
        `二、婚姻存续期间无共同财产，婚前财产归各自所有。\n` +
        `三、无共同债务，任何一方对外负债，由负债方承担。\n` +
        `四、共同财产在【/确认离婚】时各自分得一半。\n` +
        `五、亲密值将在【/确认离婚】时【清零】`;

      await sendAtText(agreement, {
        buttons: [[['确认离婚', '确认离婚', 'input']], ...marriageButtons],
      });
      return;
    }

    if (/确认离婚/.test(event.current.MessageText)) {
      const result = divorce(event.current.UserId);
      if (!result) {
        await sendAtText(`\n醒醒吧，你连对象都没有，跟锤子离婚呢~`, { buttons: marriageButtons });
        return;
      }
      await sendAtText(`\n没想到你们走到了这一步，那就将来再会吧~`, { buttons: marriageButtons });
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
        await replyWithPartner(partner, (fmd) =>
          fmd.addText(`\n你今天已经有对象啦 `).addMention(partner).addText(`\n别三心二意了！`)
        );
        return;
      }

      if (status === 'empty') {
        await sendAtText(`\n群里已经没有单身的人啦，你今天是单身贵族哦~`, {
          buttons: marriageButtons,
        });
        return;
      }

      await replyWithPartner(picked, (fmd) =>
        fmd.addText('你今天的对象是 ').addMention(picked).addText('\n看好ta哦，别让ta被抢走了~')
      );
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
        await sendAtText(`\n你还没对象呢，提升个锤子好感！`, { buttons: marriageButtons });
        return;
      }
      const partner = getPartner(marriage, event.current.UserId);

      let result: FavorResult | null;
      try {
        result = applyFavor(event.current.UserId, action);
      } catch (e: any) {
        if (e.message === 'IN_CD') {
          await sendAtText(
            `你还有${e.left}秒cd来提升好感,基础cd为20s，最长为2分钟，好感度越高，cd越长哦~\npass: 🚫禁止恶意重复刷指令，一经发现拉黑处理!`
          );
          return;
        }
        throw e;
      }

      if (!result) {
        await sendAtText(`\n你还没对象呢，提升个锤子好感！`, { buttons: marriageButtons });
        return;
      }

      const tipMap: Record<string, string> = {
        kiss: `\n恭喜！你和 `,
        shy: `\n恭喜！你和 `,
        shopping: `\n恭喜！你和 `,
        cook: `哼！竟然让对象做饭，你和 `,
        hit: `\n坏蛋！你和 `,
      };
      const suffixMap: Record<string, string> = {
        kiss: ` 的恩爱值增加了${result.delta}捏~`,
        shy: ` 的恩爱值增加了${result.delta}捏~`,
        shopping: ` 的恩爱值增加了${result.delta}捏~`,
        cook: ` 的恩爱值减少了${Math.abs(result.delta)} !!!`,
        hit: ` 的恩爱值变鸭蛋了！！！`,
      };

      await sendAtText('', {
        buttons: favorButtons,
        md: (fmd) =>
          withFavorTip(
            fmd.addText(tipMap[action]).addMention(partner).addText(suffixMap[action]),
            result.favor
          ),
      });
      return;
    }
  });
};
