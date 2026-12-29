import { updateSetting } from '@src/features/setting/service';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendAtImage, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import Cfg from '@src/app/config';
import { sleep } from '@src/shared/utils/index';
import { useEvent } from 'alemonjs';

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });

  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    const txt = event.current.MessageText.replace(/.*奶酪设置/, '');
    if (!txt) {
      const img = await Pictures('setting', {
        data: Cfg.description,
      });
      if (typeof img != 'boolean') {
        await sendAtImage(img);
      } else {
        await sendAtText('图片加载失败');
      }
      next();
      return;
    }

    if (!event.current.IsMaster) {
      await sendAtText('请找主人进行设置~');
      next();
      return;
    }

    const field = Cfg.description
      .flatMap((group) => group.value.map((prop) => ({ group: group.key, ...prop })))
      .find((prop) => txt.startsWith(prop.title));
    if (!field) await sendAtText('未找到关键字，请重新设置!');
    else {
      const raw = txt.slice(field.title.length);
      if (raw) Cfg.setConfig(updateSetting(field.group, field.prop, raw), [field.prop], field.group);
    }

    await sleep(500);

    // pic
    const img = await Pictures('setting', {
      data: Cfg.description,
    });

    // send
    if (typeof img != 'boolean') {
      await sendAtImage(img);
    } else {
      await sendAtText('图片加载失败');
    }
  });
};
