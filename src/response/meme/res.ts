import { rankPage } from '@src/shared/ranking';
import { useErrorContext, useErrorHandler } from '@src/infrastructure/platform/error';
/**
 * 看图识梗（SQLite 版）
 */
import { sendAtImage, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { useEventStore } from '@src/infrastructure/state/index';
import type { IGroup } from '@src/features/meme/types';
import Cfg from '@src/app/config';
import { useEvent } from 'alemonjs';
import { readFileSync } from 'fs';

import { ensureGroup, getGroup, getGroupScoreRank, updateGroupField } from '@src/features/meme/store';

import {
  clearTimers as stopTimers,
  startQuestion,
  setDifficulty,
  submitAnswer,
  questionTs,
  questionDegree,
  qsDegree,
  isInGame,
  intervalCache,
} from '@src/features/meme/service';
export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });

  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    if (
      /^(?:结束|\d+)$/.test(event.current.MessageText) &&
      (!event.current.GuildId || !isInGame(event.current.GuildId))
    )
      return next();
    if (!event.current.GuildId) {
      await sendAtText('仅支持群聊~');
      next();
      return;
    }

    const inGame = isInGame(event.current.GuildId);
    const cfg = Cfg.getConfig('meme');

    // 确保群对象存在（首次按默认值创建）
    ensureGroup(event.current.GuildId, { degree: 6, cd: cfg.timeout });

    // 拿最新的群对象（每次从 DB 读，保证状态一致）
    const groupData = (): IGroup => getGroup(event.current.GuildId)!;

    // 清理该群所有计时器
    const clearTimers = () => stopTimers(event.current.GuildId);
    // 发起看图识梗
    const sendQs = async () => {
      const question = startQuestion(event.current.GuildId, () => {
        sendAtText(`已超时结束，请重新发起【看图识梗】！\n`, {
          md: (fmd) =>
            fmd
              .addText(`当前难度等级${qsDegree(groupData().degree)}\n`)
              .addButton('简单', { data: '识梗难度设置简单' })
              .addText(' | ')
              .addButton('一般', { data: '识梗难度设置一般' })
              .addText(' | ')
              .addButton('困难', { data: '识梗难度设置困难' })
              .addText(' | ')
              .addButton('地狱', { data: '识梗难度设置地狱' })
              .addNewline()
              .addText(`(答对分别加 1 | 2 | 3 | 4 分)`),
          btns: (fbg) => fbg.addRow().addButton('看图识梗', '看图识梗').addButton('懂王排行', '懂王排行'),
        }).catch?.(useErrorHandler);
      });
      const data = {
        url: question.QsPic,
        choices: question.mixedAns,
        tip: `你认为这个梗是（回答序号）`,
      };

      if (!Cfg.getConfig('meme')?.merge_img) {
        await sendAtImage(readFileSync(data.url), {
          md: (fmd) => {
            fmd.addBold(data.tip).addNewline();
            data.choices.forEach((item, index) => {
              fmd
                .addBold(`【${index}】`)
                .addButton(item.title, { data: `${index}` })
                .addNewline();
            });
            fmd.addDivider().addText(`${groupData().cd} 秒后自动超时结束...`);
            return fmd;
          },
        });
      } else {
        const img = await Pictures('memeQs', { data });
        if (typeof img != 'boolean') {
          await sendAtImage(img);
        } else {
          await sendAtText('图片加载失败');
        }
      }
    };

    if (/看图识梗/.test(event.current.MessageText)) {
      await sendQs();
      return;
    }

    // ============ 懂王排行 ============
    if (/懂王排行/.test(event.current.MessageText)) {
      const store = useEventStore();
      const group = await store.getGroup();
      const members = group?.members || {};

      const rankRows = getGroupScoreRank(event.current.GuildId);

      const rankList = rankRows.map((row) => ({
        avatar: members[row.userId]?.avatar,
        playerId: row.userId,
        score: row.score,
        nick: members[row.userId]?.username,
      }));

      const requested = Number(event.current.MessageText.match(/懂王排行\s*(\d+)/)?.[1] ?? 0);
      const result = rankPage(rankList, event.current.UserId, requested);
      if ('error' in result) {
        await sendAtText(result.error);
        return;
      }
      const data1 = result.data;
      const img = await Pictures('memeRank', { data: data1 });
      if (typeof img != 'boolean') await sendAtImage(img);
      else await sendAtText('图片加载失败');
      return;
    }

    // ============ 难度设置 ============
    if (/识梗难度设置(简单|一般|困难|地狱)/.test(event.current.MessageText)) {
      const level = event.current.MessageText.match(/识梗难度设置(简单|一般|困难|地狱)/)![1];
      setDifficulty(event.current.GuildId, level);
      await sendAtText('已将识梗难度设置为 ' + level);
      return;
    }

    // ============ 答题（优先级最低） ============
    if (inGame) {
      // 结束
      if (/结束/.test(event.current.MessageText)) {
        clearTimers();
        updateGroupField(event.current.GuildId, 'status', 'idle');
        await sendAtText('已结束本次竞答！');
        return;
      }

      const playerAns = event.current.MessageText;
      const ansCount = questionDegree(event.current.GuildId);

      // 检测回答是否有效
      const match = playerAns.match(/^\d+$/);
      let answerNumber = -1;
      let validAnswer = false;
      if (match) {
        answerNumber = parseInt(match[0], 10);
        if (answerNumber >= 0 && answerNumber < ansCount) validAnswer = true;
      }

      if (!validAnswer) {
        if (groupData().status === 'questioning') {
          const now = Date.now();
          const leftCD = Math.ceil(groupData().cd - (now - questionTs[event.current.GuildId]) / 1000);
          await sendAtText(
            `回答无效哦~请回复答案对应序号！\n发送【结束】可取消本次答题~\npass: 将在 ${leftCD} 秒后自动结束！`
          );
        } else {
          await sendAtText('已经被抢答了哦，请等待下一题生成~');
        }
        return;
      }

      const result = submitAnswer(event.current.GuildId, event.current.UserId, answerNumber);
      if (!result) {
        await sendAtText('已经被抢答了哦，请等待下一题生成~');
        return;
      }
      if (result.correct) {
        const rightTip = `恭喜答对！获得【${result.points}】分奖励！\n您当前分数为：${result.score} !\n`;

        if (!Cfg.getConfig('meme')?.merge_img) {
          await sendAtText(rightTip, {
            md: (fmd) => fmd.addText(cfg.interval + ' 秒后将自动发送下一题...'),
          });
        } else {
          const img = await Pictures('memeQs', {
            data: {
              avatar: event.current.UserAvatar || '',
              url: result.item.pic,
              tip: rightTip,
            },
          });
          if (typeof img != 'boolean') await sendAtImage(img);
          else await sendAtText('图片加载失败');
        }
      } else {
        const errorTip = `不对呢~正确答案是\n【${result.answer}】(${result.item?.title})!\n恭喜错失 ${result.points} 分奖励！\n嘤嘤嘤~您当前分数为：${result.score} \n`;
        if (!Cfg.getConfig('meme')?.merge_img) {
          await sendAtText(errorTip, {
            md: (fmd) => fmd.addText(cfg.interval + ' 秒后将自动发送下一题...'),
          });
        } else {
          const img = await Pictures('memeQs', {
            data: {
              avatar: event.current.UserAvatar || '',
              url: result.item.pic,
              tip: errorTip,
            },
          });
          if (typeof img != 'boolean') await sendAtImage(img);
          else await sendAtText('图片加载失败');
        }
      }

      // 启动冷却计时器
      if (intervalCache[event.current.GuildId]) {
        clearTimeout(intervalCache[event.current.GuildId]);
      }
      intervalCache[event.current.GuildId] = setTimeout(() => {
        delete intervalCache[event.current.GuildId];
        if (getGroup(event.current.GuildId)?.status !== 'answered') return;
        void sendQs().catch(useErrorHandler);
      }, cfg.interval * 1000);

      return;
    } else {
      next();
    }
  });
};
