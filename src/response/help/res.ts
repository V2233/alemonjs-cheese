import { helpDirectory } from '@src/features/help/directory';
import { materialHelpText } from '@src/features/materials/help';
import type { Button, Buttons } from '@src/infrastructure/platform/buttonLayout';
import { marriageButtons } from '@src/features/marry/ui/tips';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import { pluginInfo } from '@src/package';
import Cfg from '@src/app/config';
import { useEvent } from 'alemonjs';
import { readFileSync } from 'fs';
import YAML from 'yaml';
import { join, resolve } from 'path';

type HelpGroup = { title: string; desc?: string; list: { label: string; desc: string }[] };
function customPages(groups: HelpGroup[]) {
  const pages: HelpGroup[][] = [[]];
  let count = 0;
  for (const group of groups) {
    for (let i = 0; i < group.list.length || i === 0;) {
      if (count === 8 || pages.at(-1)!.length >= 2) {
        pages.push([]);
        count = 0;
      }
      const list = group.list.slice(i, i + 8 - count);
      pages.at(-1)!.push({ ...group, list });
      count += list.length;
      if (!list.length) break;
      i += list.length;
    }
  }
  return pages;
}

export default async () => {
  const [event, next] = useEvent({ selects: ['message.create', 'private.message.create'] });

  await useErrorContext(async () => {
    const text = event.current.MessageText;
    const configCommand = text.match(/^[#/]?奶酪(查看|更改)帮助配置/);
    const saving = configCommand?.[1] === '更改';
    let previewCustom = false;
    if (saving) {
      if (!event.current.IsMaster) {
        await sendAtText('请找主人进行设置~', { buttons: [[['奶酪帮助', '/奶酪帮助']]] });
        return;
      }
      const data = YAML.parse(event.current.MessageText.slice(configCommand[0].length).replace(/^\+/, ''));
      if (!data || typeof data !== 'object' || Array.isArray(data))
        throw new Error('帮助配置必须为 YAML 对象');
      if (data.custom?.reg) new RegExp(data.custom.reg);
      Cfg.setYamlAll('help', data);
      previewCustom = !!data.custom;
    }
    const help = Cfg.getConfig('help');
    const pageCommand = text.match(/^[#/]?奶酪自定义帮助第(\d+)页$/);
    const custom = saving
      ? previewCustom
      : !configCommand && (!!pageCommand || new RegExp(help?.custom?.reg || '^我的帮助').test(text));
    const menu = text.match(/^(?:\/|#)?奶酪帮助(?: (运势|识梗|群友|工具|素材))?$/);
    if (custom || menu || saving) {
      const category = custom ? undefined : menu?.[1];
      const groups: Record<string, string[]> = {
        素材: [],
        运势: ['今日运势'],
        识梗: ['看图识梗'],
        群友: ['娶群友'],
        工具: ['自定义帮助图', '其它', '合成头像'],
      };
      const enabled = Cfg.getConfig('composite_img').enabled === true;
      const directory = helpDirectory(enabled);
      const navigation = directory.map(({ name, command }) => [name, command] as const);
      const materialLinks: Buttons[number] = [
        ['素材管理', '/奶酪素材'],
        ['素材指令', directory.find((item) => item.name === '素材')!.command],
      ];
      const tools: Buttons = [
        [
          ['奶酪设置', '奶酪设置'],
          ['排版', '/md'],
          ['图表', '/mm'],
        ],
        enabled ? [['头像合成', '头像合成帮助']] : [],
        materialLinks,
        [
          ['查看配置', '/奶酪查看帮助配置'],
          ['更改配置', '/奶酪更改帮助配置', 'input'],
        ],
      ];
      const actions: Record<string, Buttons> = {
        运势: [
          [
            ['今日运势', '今日运势'],
            ['历史运势', '历史运势'],
            ['财富榜', '运势财富榜'],
          ],
          [
            ['祝福@', '祝福', 'input'],
            ['诅咒@', '诅咒', 'input'],
            ['逆天改命', '逆天改命', 'input'],
          ],
        ],
        识梗: [
          [
            ['看图识梗', '看图识梗'],
            ['懂王排行', '懂王排行'],
          ],
          ['简单', '一般', '困难', '地狱'].map((level) => [level, '识梗难度设置' + level, 'input'] as const),
        ],
        群友: marriageButtons,
        工具: tools,
        素材: [
          [
            ['素材状态', '/奶酪素材'],
            ['缺失素材', '/奶酪缺失素材'],
          ],
          [
            ['安装识梗', '/奶酪安装素材 识梗'],
            ['安装运势', '/奶酪安装素材 运势'],
          ],
          [
            ['安装全部', '/奶酪安装素材 全部'],
            ['更新素材', '/奶酪更新素材'],
          ],
          [
            ['检查素材', '/奶酪检查素材'],
            ['修复素材', '/奶酪修复素材'],
          ],
        ],
      };
      const home: Buttons = [
        navigation.slice(0, 3),
        navigation.slice(3),
        ...(event.current.IsPrivate
          ? tools.slice(0, 2)
          : [
              [
                ['今日运势', '/今日运势'],
                ['看图识梗', '/看图识梗'],
              ] as const,
            ]),
        event.current.IsPrivate
          ? [['素材状态', '/奶酪素材']]
          : [
              ['奶酪设置', '/奶酪设置'],
              ['素材状态', '/奶酪素材'],
            ],
      ];
      const edit: Buttons = [
        [
          ['查看配置', '/奶酪查看帮助配置'],
          ['继续修改', '/奶酪更改帮助配置', 'input'],
        ],
      ];
      const buttons: Buttons = custom
        ? [[['奶酪帮助', '奶酪帮助']]]
        : category
          ? [
              ...(event.current.IsPrivate && category !== '工具' && category !== '素材'
                ? []
                : actions[category]),
              [['返回导航', '/奶酪帮助']],
            ]
          : saving
            ? [navigation.slice(0, 3), navigation.slice(3), ...edit]
            : home;
      let logoImg = help?.custom?.logo_img as string;
      if (custom && logoImg && !logoImg.startsWith('http')) logoImg = resolve(pluginInfo.DATA_PATH, logoImg);
      const list = [...((custom ? help.custom?.list : help.default) ?? [])];
      if (enabled && !custom && !list.some((group) => group.title === '合成头像')) {
        list.push({
          title: '合成头像',
          desc: '',
          list: [
            { label: '/头像合成帮助', desc: '查看合成说明' },
            { label: '/搜索图片星星', desc: '输入关键词查找素材' },
            { label: '/获取图片0', desc: '预览第一个素材' },
            { label: '/合成头像0', desc: '可 @群友' },
            { label: '/混合模式', desc: '查看或设置合成效果' },
            { label: '/搜索图片第2页', desc: '切换当前搜索结果' },
          ],
        });
      }
      const pages = custom ? customPages(list) : [];
      const page = Math.min(Number(pageCommand?.[1]) || 1, pages.length);
      const nav: Button[] = [];
      if (page > 1) nav.push(['上一页', '/奶酪自定义帮助第' + (page - 1) + '页']);
      if (page < pages.length) nav.push(['下一页', '/奶酪自定义帮助第' + (page + 1) + '页']);
      const visible = custom
        ? pages[page - 1]
        : category
          ? list.filter((group) => groups[category].includes(group.title))
          : list;
      const overview = !custom && !category;
      const materials = category === '素材';
      const data = custom
        ? {
            ...help.custom,
            title:
              (help.custom?.title || '自定义帮助') + (pages.length > 1 ? ` · ${page}/${pages.length}` : ''),
            list: visible,
            logo_img: logoImg,
          }
        : {
            title: category ? '奶酪帮助 · ' + category : '奶酪帮助',
            desc: 'Cheese Menu',
            list: visible,
            logo_img: resolve(pluginInfo.PUBLIC_PATH, 'cheese.png'),
          };
      await sendCard({
        image: Pictures('help', {
          data: { ...data, category, materials, overview, avatars: enabled, tools: category === '工具' },
        }),
        buttons: custom ? [nav, ...buttons, ...(saving ? edit : [])] : buttons,
        caption: saving ? '帮助配置已更新。' : undefined,
        fallback: [
          ...(saving ? ['帮助配置已更新。'] : []),
          data.title,
          ...(overview
            ? directory.map((row) => row.command + '\n' + row.desc)
            : visible.map((group) =>
                [group.title, ...group.list.map((item) => item.label + ' · ' + item.desc)].join('\n')
              )),
          ...(category === '工具' ? ['/奶酪帮助 素材'] : []),
          ...(materials ? [materialHelpText] : []),
        ].join('\n\n'),
      });
      return;
    }

    if (configCommand) {
      const yamlPath = join(pluginInfo.DATA_PATH, 'config', 'help.yaml');
      const pages = [''];
      for (const line of readFileSync(yamlPath, 'utf-8').split(/(?<=\n)/)) {
        for (const part of line.match(/[\s\S]{1,800}/gu) ?? []) {
          if (pages.at(-1) && pages.at(-1).length + part.length > 800) pages.push('');
          pages[pages.length - 1] += part;
        }
      }
      const requested = Number(event.current.MessageText.match(/查看帮助配置\s*(\d+)$/)?.[1]) || 1;
      const page = Math.min(requested, pages.length);
      const nav: Button[] = [];
      if (page > 1) nav.push(['上一页', '/奶酪查看帮助配置 ' + (page - 1)]);
      if (page < pages.length) nav.push(['下一页', '/奶酪查看帮助配置 ' + (page + 1)]);
      await sendAtText(
        `帮助配置 · ${page}/${pages.length}\n\n${pages[page - 1]}\n\n修改时请在 /奶酪更改帮助配置 后附上完整 YAML。`,
        {
          buttons: [
            nav,
            [
              ['更改配置', '/奶酪更改帮助配置', 'input'],
              ['奶酪帮助', '/奶酪帮助'],
            ],
          ],
        }
      );
      return;
    }

    next();
  });
};
