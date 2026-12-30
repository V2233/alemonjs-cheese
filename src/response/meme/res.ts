import { answerImage } from '@src/infrastructure/materials/cache';
import { chatRankSize, rankPage, rankText } from '@src/shared/ranking';
import { useErrorContext, useErrorHandler } from '@src/infrastructure/platform/error';
/**
 * 看图识梗（SQLite 版）
 */
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { getGlobalEventStore, useEventStore } from '@src/infrastructure/state/index';
import type { IGroup } from '@src/features/meme/types';
import Cfg from '@src/app/config';
import { useEvent } from 'alemonjs';

import { numberButtons, pageButtons, type Buttons } from '@src/infrastructure/platform/buttonLayout';

import { ensureGroup, getGroup, getGroupScoreRank, updateGroupField } from '@src/features/meme/store';

import {
  clearTimers as stopTimers,
  currentRound,
  startQuestion,
  setDifficulty,
  submitAnswer,
  questionTs,
  questionPoints,
  questionDegree,
  qsDegree,
  isInGame,
  isOpening,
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
    const stopping =
      /^[#/]?结束$/.test(event.current.MessageText) &&
      !!event.current.GuildId &&
      isOpening(event.current.GuildId);
    if (
      !stopping &&
      /^[#/]?(?:结束|\d+)$/.test(event.current.MessageText) &&
      (!event.current.GuildId || !isInGame(event.current.GuildId))
    )
      return next();
    if (!event.current.GuildId) {
      await sendAtText('仅支持群聊~', { buttons: [[['识梗帮助', '/奶酪帮助 识梗']]] });
      next();
      return;
    }

    const guild = event.current.GuildId;
    const action = event.current.MessageText.match(/^(?:\/|#)?奶酪(?:答题 (\d+)|结束) @([a-f0-9-]+)$/);

    const progress: Buttons = [
      [
        ['懂王排行', '/懂王排行'],
        ['识梗帮助', '/奶酪帮助 识梗'],
      ],
    ];
    if (action && currentRound(guild) !== action[2]) {
      await sendAtText('该题已结束或已更换，请查看最新题目。', { buttons: progress });
      return;
    }
    const menu: Buttons = [
      [
        ['再来一题', '看图识梗'],
        ['懂王排行', '懂王排行'],
      ],
      ['简单', '一般', '困难', '地狱'].map((level) => [level, '识梗难度设置' + level, 'input'] as const),
    ];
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
      const question = await startQuestion(event.current.GuildId, (degree) => {
        const { group, mixedAns, QsPic } = question;
        const answer = `【${group.ans}】${mixedAns[group.ans].title}`;
        const caption = '时间到！本轮无人作答。';
        void sendCard({
          image: Pictures('memeQs', {
            data: {
              url: QsPic,
              answer,
              level: qsDegree(degree),
              points: questionPoints(degree),
              tip: '',
              timeout: true,
            },
          }),
          caption,
          fallback: `${caption}\n正确答案：${answer}\n本轮难度：${qsDegree(degree)} · 答对 +${questionPoints(degree)} 分`,
          buttons: menu,
          current: () => !currentRound(guild),
        }).catch(useErrorHandler);
      });
      const { round, mixedAns, QsPic, group } = question;
      const hint = `${event.current.Platform === 'qq-bot' ? '点击按钮或' : ''}回复序号（如 /0）`;
      const tip = `${qsDegree(group.degree)} · 限时 ${group.cd} 秒\n${hint}`;
      const options = mixedAns.map((item, i) => `【${i}】${item.title}`).join('\n');
      const merged = cfg.merge_img;
      const current = () => currentRound(guild) === round && groupData().status === 'questioning';
      // 合并图失败时仍可用原题图和文字选项继续作答。
      const image = merged
        ? await Pictures('memeQs', {
            data: {
              url: QsPic,
              choices: mixedAns,
              tip,
              seconds: group.cd,
              level: qsDegree(group.degree),
              points: questionPoints(group.degree),
            },
          }).catch(() => null)
        : null;
      if (!current()) return;
      await sendCard({
        image: image || question.bytes,
        caption: image ? undefined : tip + '\n\n' + options,
        plainHint: '/结束 | /懂王排行',
        fallback: '题图加载失败。\n发送 /看图识梗 可重新出题。\n\n' + options,
        buttons: [
          ...numberButtons(mixedAns.length, (i) => `/奶酪答题 ${i} @${round}`),
          [
            ['结束', '/奶酪结束 @' + round],
            ['懂王排行', '懂王排行'],
          ],
        ],
        current,
      });
    };

    if (/看图识梗/.test(event.current.MessageText)) {
      await sendQs();
      return;
    }

    // ============ 懂王排行 ============
    if (/懂王排行/.test(event.current.MessageText)) {
      const group = getGlobalEventStore() ? await useEventStore().getGroup() : undefined;
      const members = group?.members || {};

      const rankRows = getGroupScoreRank(event.current.GuildId);

      const rankList = rankRows.map((row) => ({
        avatar: members[row.userId]?.avatar,
        playerId: row.userId,
        score: row.score,
        nick: members[row.userId]?.username || row.userId,
      }));

      const requested = Number(event.current.MessageText.match(/懂王排行\s*(\d+)/)?.[1] ?? 0);
      const result = rankPage(rankList, event.current.UserId, requested, chatRankSize);
      if ('error' in result) {
        await sendAtText(result.error, {
          buttons: [
            [
              ['第一页', '懂王排行1'],
              ['我的排名', '懂王排行'],
            ],
          ],
        });
        return;
      }
      const data1 = result.data;
      const { currentPage, sliceNum, playerSum, list } = data1;
      await sendCard({
        image: Pictures('memeRank', { data: data1 }),
        fallback: rankText(
          '懂王排行',
          currentPage,
          sliceNum,
          list.map((r) => (r.nick || r.playerId) + ' · ' + r.score + ' 分')
        ),
        buttons: [
          pageButtons('懂王排行', currentPage, Math.ceil(playerSum / sliceNum)),
          [
            ['看图识梗', '看图识梗'],
            ['帮助', '奶酪帮助'],
          ],
        ],
      });
      return;
    }

    // ============ 难度设置 ============
    if (/识梗难度设置(简单|一般|困难|地狱)/.test(event.current.MessageText)) {
      const level = event.current.MessageText.match(/识梗难度设置(简单|一般|困难|地狱)/)![1];
      setDifficulty(event.current.GuildId, level);
      await sendAtText((inGame ? '下一题难度：' : '已将识梗难度设置为 ') + level, {
        buttons: inGame ? [[['懂王排行', '懂王排行']]] : menu,
      });
      return;
    }

    // ============ 答题（优先级最低） ============
    if (inGame || stopping) {
      // 结束
      if (/结束/.test(event.current.MessageText)) {
        clearTimers();
        updateGroupField(event.current.GuildId, 'status', 'idle');
        await sendAtText('已结束本次竞答！', { buttons: menu });
        return;
      }

      const playerAns = action?.[1] ?? event.current.MessageText.replace(/^[#/]/, '');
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
          const round = currentRound(guild);
          await sendAtText(
            `序号无效，请回复 0 到 ${ansCount - 1}。\n剩余时间：${leftCD} 秒\n发送 /结束 可停止答题。`,
            {
              buttons: round
                ? [
                    ...numberButtons(ansCount, (i) => `/奶酪答题 ${i} @${round}`),
                    [['结束', '/奶酪结束 @' + round]],
                  ]
                : progress,
            }
          );
        } else {
          await sendAtText('已经被抢答了哦，请等待下一题生成~', { buttons: progress });
        }
        return;
      }

      const result = submitAnswer(event.current.GuildId, event.current.UserId, answerNumber);
      if (!result) {
        await sendAtText('已经被抢答了哦，请等待下一题生成~', { buttons: progress });
        return;
      }
      const round = currentRound(guild)!;
      const tip =
        (result.correct
          ? `答对啦！本轮 +${result.points} 分\n当前积分：${result.score} 分`
          : `答错啦！正确答案是【${result.answer}】${result.item.title}。`) +
        `\n${cfg.interval} 秒后下一题。`;
      const current = () => currentRound(guild) === round;
      try {
        await sendCard({
          image:
            (cfg.merge_result ?? cfg.merge_img)
              ? Pictures('memeQs', {
                  data: {
                    avatar: event.current.UserAvatar || '',
                    name: event.current.UserName || event.current.UserId,
                    correct: result.correct,
                    answer: `【${result.answer}】${result.item.title}`,
                    score: result.score,
                    points: result.points,
                    interval: cfg.interval,
                    url: await answerImage(result.item.pic, result.item.id),
                    tip,
                  },
                })
              : undefined,
          plainHint: '/结束 | /懂王排行',
          fallback: tip,
          buttons: [
            [
              ['结束', '/奶酪结束 @' + round],
              ['懂王排行', '懂王排行'],
            ],
          ],
          current,
        });
      } finally {
        if (current()) {
          // 启动冷却计时器
          if (intervalCache[event.current.GuildId]) {
            clearTimeout(intervalCache[event.current.GuildId]);
          }
          intervalCache[event.current.GuildId] = setTimeout(() => {
            delete intervalCache[event.current.GuildId];
            if (!current() || isOpening(guild) || getGroup(guild)?.status !== 'answered') return;
            void sendQs().catch(useErrorHandler);
          }, cfg.interval * 1000);
        }
      }

      return;
    } else {
      next();
    }
  });
};
