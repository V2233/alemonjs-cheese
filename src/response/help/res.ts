import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendAtImage, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { pluginInfo } from '@src/package';
import Cfg from '@src/app/config';
import { sleep } from '@src/shared/utils/index';
import { useEvent } from 'alemonjs';
import { readFileSync } from 'fs';
import YAML from 'yaml';
import { join, resolve } from 'path';

export default async () => {
  const [event, next] = useEvent({ selects: ['message.create', 'private.message.create'] });

  await useErrorContext(async () => {
    const help = Cfg.getConfig('help');
    const custom_reg = new RegExp(help?.custom?.reg || '^我的帮助');

    if (custom_reg.test(event.current.MessageText)) {
      let logoImg = help?.custom?.logo_img as string;
      if (logoImg) logoImg = logoImg.startsWith('http') ? logoImg : resolve(pluginInfo.DATA_PATH, logoImg);
      const img = await Pictures('help', {
        data: {
          title: help?.custom?.title,
          desc: help?.custom?.desc,
          list: help?.custom?.list,
          width: help?.custom?.width,
          logo: help?.custom?.logo,
          logo_img: logoImg,
        },
      });
      // send
      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }
      return;
    }

    if (/^(\/|#)?奶酪帮助$/.test(event.current.MessageText)) {
      const img = await Pictures('help', {
        data: {
          title: '奶酪帮助',
          desc: 'Cheese Menu',
          list: help.default ?? [],
          logo_img: resolve(pluginInfo.PUBLIC_PATH, 'cheese.png'),
        },
      });
      // send
      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }

      return;
    }

    if (/奶酪(查看|更改)帮助配置(.*)/.test(event.current.MessageText)) {
      const yamlPath = join(pluginInfo.DATA_PATH, 'config', 'help.yaml');
      if (event.current.MessageText.includes('更改')) {
        if (!event.current.IsMaster) {
          await sendAtText('请找主人进行设置~');
          return;
        }
        const data = YAML.parse(event.current.MessageText.replace(/.*奶酪更改帮助配置(\+)?/, ''));
        if (!data || typeof data !== 'object' || Array.isArray(data))
          throw new Error('帮助配置必须为 YAML 对象');
        if (data.custom?.reg) new RegExp(data.custom.reg);
        Cfg.setYamlAll('help', data);
        await sendAtText('修改成功！');
      } else {
        await sendAtText(readFileSync(yamlPath, 'utf-8'));
        await sleep(2000);
        await sendAtText('请发送 奶酪更改帮助配置+以上配置 进行修改~');
      }
      return;
    }

    next();
  });
};
