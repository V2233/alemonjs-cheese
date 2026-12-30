import { sessionMap } from '@src/app/sessions';
import { downloadImage as download } from '@src/infrastructure/materials/cache';
import { randomUUID } from 'node:crypto';
import { numberButtons, type Button, type Buttons } from '@src/infrastructure/platform/buttonLayout';
import Cfg from '@src/app/config';
import { cacheMask, reqPngList, savePngList } from '@src/features/uni_emotions/service';
import { useErrorContext } from '@src/infrastructure/platform/error';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { Pictures } from '@src/infrastructure/render/index';
import type { IEmoDetail } from '@src/features/uni_emotions/types';
import { ResultCode, useEvent, useMention } from 'alemonjs';

import { mixMode, modePage, modePageFor, modePages } from '@src/features/uni_emotions/utils/mixMode';

type Search = {
  selected?: { token: string; id: number; originUrl: string };
  token: string;
  list: IEmoDetail[];
  keyword: string;
  page: number;
};
const searches = sessionMap<Search>();
const tools: Buttons = [
  [
    ['搜索图片', '搜索图片', 'input'],
    ['混合模式', '混合模式'],
    ['帮助', '头像合成帮助'],
  ],
];
const pageSize = 15;
const pendingSearches = sessionMap<symbol>();
const modes = sessionMap<string>();
const sessionLimit = 256;

function remember<T>(records: Map<string, T>, key: string, value: T) {
  records.delete(key);
  if (records.size >= sessionLimit) records.delete(records.keys().next().value!);
  records.set(key, value);
}

function showModes(page: number, mixBlendMode: string, token?: string) {
  const suffix = token ? ' @' + token : '';
  if (page < 1 || page > modePages)
    return sendAtText(`混合模式共 ${modePages} 页，请选择有效页码。`, {
      buttons: [
        [
          ['首页', '/混合模式'],
          ['末页', '/混合模式第' + modePages + '页'],
        ],
      ],
    });
  const data = modePage(page, mixBlendMode);
  const nav: Button[] = [];
  if (page > 1) nav.push(['上一页', `/混合模式第${page - 1}页` + suffix]);
  if (page < modePages) nav.push(['下一页', `/混合模式第${page + 1}页` + suffix]);
  const choices = data.items.map(
    ({ id, desc, label }) => [id + (label ?? desc), `/混合模式${id}` + suffix] as const
  );
  return sendCard({
    image: Pictures('blendModes', { data }),
    fallback: [
      `混合模式 · 第 ${page}/${modePages} 页\n当前 ${data.current}`,
      ...data.items.map((item) => `/混合模式${item.id}  ${item.desc} (${item.name})\n${item.detail}`),
    ].join('\n\n'),
    buttons: [
      choices.slice(0, 2),
      choices.slice(2),
      nav,
      [
        ['搜索图片', '/搜索图片', 'input'],
        ['合成帮助', '/头像合成帮助'],
      ],
    ],
  });
}

export default async () => {
  const [event, next] = useEvent({
    selects: ['message.create', 'private.message.create'],
  });

  if (!event.match.selects) {
    next();
    return;
  }

  await useErrorContext(async () => {
    const text = event.current.MessageText;
    const key = JSON.stringify([
      event.current.Platform,
      event.current.BotId,
      event.current.GuildId,
      event.current.UserId,
    ]);
    const last = searches.get(key);
    // 在下载图片前固定本次合成使用的模式。
    const mixBlendMode = modes.get(key) ?? 'overlay';
    const shortcut = /^[#/]?第[1-9]\d*页$/.test(text);
    const enabled = Cfg.getConfig('composite_img').enabled === true;
    if (shortcut && (!enabled || !last)) return next();
    if (!enabled) {
      await sendAtText('头像合成暂未开启。', { buttons: [[['工具帮助', '/奶酪帮助 工具']]] });
      return next();
    }
    const action = text.match(/^(?:\/|#)?(获取图片|合成头像|搜索图片翻页)(\d+) @([a-f0-9-]+)$/);
    if (action && action[3] !== last?.token)
      return sendAtText('搜索结果已更新，请使用最新列表。', { buttons: tools });
    if (shortcut || /搜索图片/.test(text)) {
      const manual = text.match(/^[#/]?(?:搜索图片)?第([1-9]\d*)页$/);
      if (manual && !last) return sendAtText('请先发送 /搜索图片 关键词。', { buttons: tools });
      const page = manual ? Number(manual[1]) - 1 : action ? Number(action[2]) : 0;
      const keyword = action || manual ? last!.keyword : text.replace(/.*搜索图片/, '').trim() || '星星';
      const request = Symbol();
      pendingSearches.set(key, request);
      let result: Awaited<ReturnType<typeof reqPngList>>;
      try {
        result = await reqPngList(keyword, page, pageSize);
        if (pendingSearches.get(key) !== request) return;
        if (result.length) await savePngList(result);
        if (pendingSearches.get(key) !== request) return;
      } catch (error) {
        if (pendingSearches.get(key) !== request) return;
        throw error;
      } finally {
        if (pendingSearches.get(key) === request) pendingSearches.delete(key);
      }
      const list: IEmoDetail[] = result
        .slice(0, pageSize)
        .map((info, id) => ({ id, url: info.largeUrl, tag: info.tagList, detail: info.detailInfo }));
      if (!list.length) return sendAtText('没有更多图片了，换个关键词试试。', { buttons: tools });
      const token = randomUUID();
      remember(searches, key, { list, token, page, keyword });
      const nav = numberButtons(list.length, (i) => `获取图片${i} @${token}`);
      nav.push([]);
      if (page > 0) nav.at(-1)!.push(['上一页', `搜索图片翻页${page - 1} @${token}`]);
      if (list.length === pageSize) nav.at(-1)!.push(['下一页', `搜索图片翻页${page + 1} @${token}`]);
      nav.at(-1)!.push(['搜索', '搜索图片', 'input']);
      return sendCard({
        image: Pictures('emoList', { data: { list, pageNo: page } }),
        buttons: nav,
        plainHint: [
          '/获取图片0',
          '/合成头像0',
          '/搜索图片星星',
          page > 0 ? `/搜索图片第${page}页` : '',
          list.length === pageSize ? `/搜索图片第${page + 2}页` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        current: () => searches.get(key)?.token === token,
        fallback: list.map((i) => i.id + ' · ' + (i.detail || i.tag || '预览图片')).join('\n'),
      });
    }
    if (/混合模式(.*)/.test(text)) {
      const bound = text.match(/ @([a-f0-9-]+)$/);
      if (bound && bound[1] !== last?.selected?.token)
        return sendAtText('素材已切换，请从当前素材重新选择模式。', { buttons: tools });
      const command = bound ? text.slice(0, -bound[0].length) : text;
      const browse = command.match(/混合模式(?:\s*第(\d+)页)?$/);
      if (browse) return showModes(Number(browse[1] ?? 1), mixBlendMode, last?.selected?.token);
      const id = Number(command.replace(/.*混合模式/, ''));
      if (!Number.isInteger(id) || id < 1 || id > mixMode.length)
        return sendAtText(`请选择 1 到 ${mixMode.length} 号混合模式。`, { buttons: tools });
      const mode = mixMode[id - 1];
      remember(modes, key, mode.name);
      if (last?.selected?.originUrl) {
        const selection = { ...last.selected };
        last.selected = selection;
        const suffix = ' @' + selection.token;
        const caption = `已切换为${mode.desc}。`;
        return sendCard({
          image: async () =>
            Pictures('makeEmo', {
              data: {
                originUrl: selection.originUrl,
                maskUrl: await cacheMask(await download(last.list[selection.id].url)),
                mixBlendMode: mode.name,
              },
            }),
          current: () => searches.get(key) === last && last.selected === selection,
          caption,
          fallback: caption + '\n预览生成失败，请重新选择素材。',
          buttons: [
            [
              ['上一模式', '/混合模式' + (id === 1 ? mixMode.length : id - 1) + suffix],
              ['下一模式', '/混合模式' + (id === mixMode.length ? 1 : id + 1) + suffix],
            ],
            [
              ['返回本页', '/混合模式第' + modePageFor(id) + '页' + suffix],
              ['查看原图', `/获取图片${selection.id} @${last.token}`],
            ],
            [['重新搜索', '/搜索图片', 'input']],
          ],
        });
      }
      return sendAtText(`混合模式已更改为【${mixMode[id - 1].desc}】`, {
        buttons: [
          [
            ['返回本页', `/混合模式第${modePageFor(id)}页`],
            ['合成帮助', '/头像合成帮助'],
          ],
          [
            ['搜索图片', '/搜索图片', 'input'],
            ...(last ? [['合成头像', '/合成头像', 'input'] as const] : []),
          ],
        ],
      });
    }
    if (/头像合成帮助/.test(text)) {
      const list = [
        { label: '/搜索图片 星星', desc: '按关键词查找素材' },
        { label: '/第2页', desc: '切换搜索结果' },
        { label: '/获取图片2', desc: '预览 2 号素材' },
        { label: '/合成头像2', desc: '合成自己的头像' },
        { label: '/合成头像2 @群友', desc: '使用群友的头像' },
        { label: '/混合模式', desc: '翻页查看效果，发送 /混合模式1 切换' },
      ];
      return sendCard({
        image: Pictures('help', {
          data: {
            title: '头像合成',
            desc: '先搜索素材，再按序号合成',
            list: [{ title: '操作指引', desc: '序号从 0 开始', list }],
          },
        }),
        fallback: ['头像合成 · 序号从 0 开始', ...list.map((row) => row.label + '  ' + row.desc)].join('\n'),
        buttons: [
          [
            ['星星素材', '搜索图片星星'],
            ['混合模式', '混合模式'],
          ],
          [['搜索图片', '搜索图片', 'input']],
        ],
      });
    }
    const match = text.match(/(获取图片|合成头像)(\d+)/);
    if (!match) return;
    const id = Number(match[2]);
    const url = last?.list[id]?.url;
    if (!last || !url)
      return sendAtText('请先发送 /搜索图片 关键词，并使用列表中的序号。', { buttons: tools });
    const suffix = ' @' + last.token;
    const preview = match[1] === '获取图片';
    const selected = { token: randomUUID(), id, originUrl: '' };
    last.selected = selected;
    const [mention] = useMention(event.current);
    const botSelf = await mention.findOne({ IsBot: false });
    const user = botSelf.code === ResultCode.Ok ? botSelf.data : null;
    const originUrl =
      (user || event.current).UserAvatar || `https://q1.qlogo.cn/g?b=qq&s=0&nk=${event.current.UserId}`;
    if (last.selected !== selected || searches.get(key) !== last) return;
    selected.originUrl = originUrl;
    return sendCard({
      image: async () => {
        const buffer = await download(url);
        if (preview) return buffer;
        return Pictures('makeEmo', { data: { originUrl, maskUrl: await cacheMask(buffer), mixBlendMode } });
      },
      current: () => searches.get(key) === last && last.selected === selected,
      plainHint: (preview ? '/合成头像' : '/获取图片') + id + '\n/混合模式\n/搜索图片 关键词',
      fallback: '素材加载失败，请重新搜索或重试。',
      buttons: [
        [
          preview ? ['合成头像', '合成头像' + id + suffix] : ['查看原图', '获取图片' + id + suffix],
          ['混合模式', '/混合模式 @' + selected.token],
        ],
        [['搜索图片', '搜索图片', 'input']],
      ],
    });
  });
};
