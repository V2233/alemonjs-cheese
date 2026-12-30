import { settingPages } from '@src/features/setting/pages';
import type { Button } from '@src/infrastructure/platform/buttonLayout';
import { updateSetting } from '@src/features/setting/service';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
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
    const pages = settingPages(Cfg.description);
    const show = (page?: string, changed?: string) => {
      const data = Cfg.description;
      const selected = settingPages(data).find((p) => p.name === page);
      const links = pages.map<Button>((p) => [p.name, p.command]);
      return sendCard({
        image: Pictures('setting', { data, page, changed }),
        caption: changed ? '设置已保存 ✓' : undefined,
        buttons: [
          links.slice(0, 3),
          links.slice(3),
          [
            ['设置目录', '/奶酪设置'],
            ['奶酪帮助', '奶酪帮助'],
          ],
        ],
        fallback:
          (changed ? '设置已保存 ✓\n' : '') +
          (selected
            ? selected.group.value.map((p) => p.title + '\n' + p.desc)
            : pages.map((p) => p.command)
          ).join(selected ? '\n\n' : '\n'),
      });
    };
    const requested = pages.find((p) => p.name === txt.trim());
    if (!txt.trim() || requested) {
      await show(requested?.name);
      next();
      return;
    }

    if (!event.current.IsMaster) {
      await sendAtText('请找主人进行设置~', { buttons: [[['设置目录', '/奶酪设置']]] });
      next();
      return;
    }

    const field = Cfg.description
      .flatMap((group) => group.value.map((prop) => ({ group: group.key, ...prop })))
      .find((prop) => txt.startsWith(prop.title));
    if (!field)
      return sendAtText('未找到设置项，请查看设置目录。', { buttons: [[['设置目录', '/奶酪设置']]] });
    const raw = txt.slice(field.title.length);
    if (raw) await Cfg.setConfig(updateSetting(field.group, field.prop, raw), [field.prop], field.group);

    await sleep(500);

    await show(
      pages.find((p) => p.group.value.some((v) => v.prop === field.prop && p.group.key === field.group))
        ?.name,
      raw ? field.prop : undefined
    );
  });
};
