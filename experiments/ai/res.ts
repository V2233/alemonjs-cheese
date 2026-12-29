//@ts-nocheck

// import { groupStore } from '@src/apps/store/res'
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendAtImage, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import Cfg from '@src/app/config';
import { getQRCode } from '@src/shared/utils/qrcode';
import { ResultCode, useMention } from 'alemonjs';
import OpenAI from 'openai';

import AiTool from '@src/features/ai/utils/tool';

const groupMsgs = {};

// const groupRole = {
//   'owner': '群主',
//   'admin': '管理员',
//   'member': '普通群员'
// }

/**
 * 入队
 * @param group_id
 * @param msg
 * @param limit
 */
const pushGroupMsgs = (group_id: string, msg, limit = 10) => {
  groupMsgs[group_id]?.msgs?.push(msg);
  while (groupMsgs[group_id]?.msgs?.lenth > limit) {
    groupMsgs[group_id]?.msgs.shift();
  }
};

const res = OnResponse(async (event, next) => {
  await useErrorContext(async () => {
    const cfg = Cfg.getConfig('ai');
    if (!cfg.is_open) return;

    if (!groupMsgs[event.GuildId]) {
      groupMsgs[event.GuildId] = {
        msgs: [],
      };
    }

    const [mention] = useMention(event);
    const botSelf = await mention.findOne({ IsBot: true });

    const prefixReg = new RegExp(cfg.prefix);

    console.log('-------------' + cfg.prefix);

    if ((cfg.prefix && prefixReg.test(event.MessageText)) || botSelf.code === ResultCode.Ok) {
      await sendAtText('该功能已暂停维护');
      next();
      return;
      // TODO
      const aiTool = new AiTool(event);
      // let roleText = await aiTool.getRoleText(e.msg, groupMsgs[e.group_id].msgs)
      const openAI = new OpenAI({
        apiKey: Cfg.getConfig('ai').api_key,
        baseURL: 'https://free.v36.cm/v1',
      });

      const roleText = await aiTool.getRoleText(
        event.MessageText.replace(prefixReg, ''),
        groupMsgs[event.GuildId].msgs
      );

      const chatCompletion = await openAI.chat.completions.create({
        messages: [{ role: 'user', content: roleText }],
        model: cfg.model || 'gpt-4o-mini', // gpt-3.5-turbo
      });

      const text = chatCompletion.choices[0].message.content || '';

      const context = aiTool.parse(text);
      await context.send();

      pushGroupMsgs(
        event.GuildId,
        {
          个人账号: event.UserId,
          昵称: event.UserName,
          发送消息: event.MessageText,
        },
        cfg.ctx_num
      );

      // 机器人
      // pushGroupMsgs(event.GuildId, {
      //   '个人账号': event.UserId,
      //   '昵称': event.UserName,
      //   '发送消息': context.msg,
      // })
      next();
      return;
    }

    if (/奶酪获取openaikey$/.test(event.MessageText)) {
      const img = await Pictures('qrcode', {
        data: {
          url: await getQRCode('https://free.v36.cm/github'),
          title: '扫码获取免费OpenaiKey',
          desc: '需要github账户验证',
        },
      });

      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }
      return;
    }

    pushGroupMsgs(
      event.GuildId,
      {
        个人账号: event.UserId,
        昵称: event.UserName,
        发送消息: event.MessageText,
      },
      cfg.ctx_num
    );
    next();
  });
}, 'message.create');
