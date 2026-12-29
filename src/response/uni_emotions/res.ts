import Cfg from '@src/app/config';
import { cacheMask, pngsList, reqPngList } from '@src/features/uni_emotions/service';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendAtImage, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import type { IEmoDetail } from '@src/features/uni_emotions/types';
import { toMarkdown } from '@src/features/markdown/service';
import { ResultCode, useEvent, useMention } from 'alemonjs';

import { mixMode } from '@src/features/uni_emotions/utils/mixMode';

let pageNo = 0;
let curKeyword = '星星';
const pageSize = 15;
let mixBlendMode = 'overlay';
const getHybridTip = () => {
  return mixMode
    .map((item, index) => `${index + 1}. **${item.desc}**\`\`\`${item.name}\`\`\`：${item.detail}`)
    .join('\n');
};

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });

  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    if (Cfg.getConfig('composite_img').enabled !== true) {
      await sendAtText('暂不可用~');
      next();
      return;
    }
    // 被At的人
    const [mention] = useMention(event.current);
    const botSelf = await mention.findOne({ IsBot: false });
    const user = botSelf.code == ResultCode.Ok ? botSelf.data : null;

    if (/混合模式(.*)/.test(event.current.MessageText)) {
      if (/混合模式$/.test(event.current.MessageText)) {
        const img = await Pictures('markdown', {
          data: {
            title: '图片合成混合模式设置',
            html: await toMarkdown(
              `## 发送\`\`\`混合模式+序号\`\`\`更改混合模式\n>当前模式：${mixBlendMode}\n` + getHybridTip()
            ),
          },
        });

        if (typeof img != 'boolean') {
          await sendAtImage(img);
        } else {
          await sendAtText('图片加载失败');
        }
      } else {
        const id = Number(event.current.MessageText.replace(/.*混合模式/, ''));
        if (!Number.isInteger(id) || id < 1 || id > mixMode.length) {
          await sendAtText('序号不对呢~');
          return;
        } else {
          mixBlendMode = mixMode[id - 1].name;
          await sendAtText(`混合模式已更改为【${mixMode[id - 1].desc}】`);
          return;
        }
      }
    }

    if (/头像合成帮助/.test(event.current.MessageText)) {
      await sendAtText(
        `--------万能头像合成--------\n\n` +
          `【(头像合成指令)】触发头像合成，默认【国庆】，加数字则合成指定背景头像\n\n` +
          `【切换关键词(关键词)】搜索并切换头像背景列表，头像合成触发指令会自动更新为该关键词,旧指令作废\n\n` +
          `【设置头像合成指令(正则指令)】用于显式设置触发头像合成的正则指令以满足复杂正则\n\n` +
          `【第2页】切换当前头像背景列表页码，默认每次发10条\n\n` +
          `【混合模式(序号)】不加序号则发送混合模式介绍\n\n` +
          `【(开启|关闭)背景预览】关闭切换关键词时的预览图片，可显著加快切换速度`
      );
    }

    if (/搜索图片(.*)/.test(event.current.MessageText)) {
      curKeyword = event.current.MessageText.replace(/.*搜索图片/, '') ?? curKeyword;

      await reqPngList(curKeyword, pageNo, pageSize);

      const pics: IEmoDetail[] = [];

      let index = 0;
      for (const info of pngsList) {
        pics.push({
          url: info.largeUrl,
          id: index,
          tag: info.tagList,
          detail: info.detailInfo,
        });
        index++;
      }

      const img = await Pictures('emoList', {
        data: {
          list: pics,
          pageNo: pageNo,
        },
      });

      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }
      // cd = setTimeout(()=>{
      //     cd && clearTimeout(cd)
      //     cd = null
      // },30 * 1000)
    }

    let match: RegExpMatchArray | null;

    if ((match = event.current.MessageText.match(/获取图片(\d+)/))) {
      const id = Number(match[1]);
      if (id < 0 || id >= pngsList.length) {
        return await sendAtText(`发送0~${pageSize - 1}`);
      }
      const url = pngsList[id].largeUrl;

      const res = await fetch(url);
      const maskBuffer = Buffer.from(await res.arrayBuffer());
      await sendAtImage(maskBuffer);
    }

    if ((match = event.current.MessageText.match(/合成头像(\d+)/))) {
      const id = Number(match[1]);
      if (id < 0 || id >= pngsList.length) {
        return await sendAtText(`发送0~${pageSize - 1}`);
      }
      let url = pngsList[id].largeUrl;

      const res = await fetch(url);
      const maskBuffer = Buffer.from(await res.arrayBuffer());

      url = await cacheMask(maskBuffer);
      const img = await Pictures('makeEmo', {
        data: {
          originUrl:
            (user ? user : event.current).UserAvatar ||
            `https://q1.qlogo.cn/g?b=qq&s=0&nk=${event.current.UserId}`,
          maskUrl: url,
          mixBlendMode,
        },
      });
      // send
      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }
    }

    if (/^第(\d+)页$/.test(event.current.MessageText)) {
      pageNo = (Number((/第(\d+)页/.exec(event.current.MessageText) || [])[1]) || 1) - 1;
    }
  });
};
