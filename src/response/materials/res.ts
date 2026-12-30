import { sessionMap } from '@src/app/sessions';
import { randomUUID } from 'node:crypto';
import { useEvent } from 'alemonjs';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { useErrorContext } from '@src/infrastructure/platform/error';
import type { Button, Buttons } from '@src/infrastructure/platform/buttonLayout';
import { Pictures } from '@src/infrastructure/render/index';
import { labels, status, missing, type Key } from '@src/infrastructure/materials/index';
import { busy, manage, canUninstall } from '@src/infrastructure/materials/installer';
import { cacheSize, trimCache } from '@src/infrastructure/materials/cache';

const keys: Key[] = ['meme', 'luck'];
const back: Buttons = [
  [
    ['素材状态', '/奶酪素材'],
    ['检查素材', '/奶酪检查素材'],
  ],
];
async function showStatus(results: string[], buttons: Buttons, caption?: string) {
  const packs = await Promise.all(
    keys.map(async (key) => ({ ...(await status(key)), ...(busy(key) ? { source: '处理中' } : {}) }))
  );
  const data = { packs, cache: ((await cacheSize()) / 1048576).toFixed(2), missing: missing.size, results };
  return sendCard({
    image: Pictures('materials', { data }),
    caption,
    fallback: [
      ...(caption ? [caption] : results),
      ...packs.map((p) => p.title + ' ' + p.source + ' ' + p.count + '/' + p.total + ' 张'),
      '缓存 ' + data.cache + ' MiB · 缺失 ' + data.missing + ' 条',
    ].join('\n'),
    buttons,
  });
}
const confirmations = sessionMap<{ command: string; until: number; token: string }>();
export default async () => {
  const [event] = useEvent({ selects: ['message.create', 'private.message.create'] });
  await useErrorContext(async () => {
    const e = event.current;
    if (!e.IsMaster)
      return sendAtText('仅机器人主人可以管理素材。', { buttons: [[['素材帮助', '/奶酪帮助 素材']]] });
    const text = e.MessageText.replace(/^[#/]?奶酪/, '').trim();
    const identity = JSON.stringify([e.Platform, e.BotId, e.GuildId, e.UserId]);
    const confirm = text.match(/^(确认|取消)素材操作 ([a-f0-9-]+)$/);
    if (confirm) {
      const pending = confirmations.get(identity);
      if (!pending || pending.until <= Date.now() || pending.token !== confirm[2])
        return sendAtText('确认已失效，请重新发起。', { buttons: back });
      confirmations.delete(identity);
      if (confirm[1] === '取消') return sendAtText('已取消。', { buttons: back });
      if (pending.command === '清理缓存') {
        await trimCache(true);
        return sendAtText('已清理动态图片缓存。', { buttons: back });
      }
      const key = pending.command.endsWith('识梗') ? 'meme' : 'luck';
      return sendAtText(await manage(key, '卸载').catch(() => '卸载失败，请检查受管目录。'), {
        buttons: back,
      });
    }
    if (/^卸载素材\s*(识梗|运势)$|^清理缓存$/.test(text)) {
      const token = randomUUID();
      confirmations.set(identity, { command: text, until: Date.now() + 60000, token });
      return sendAtText(
        '确认执行「/奶酪' +
          text +
          '」？\n旧版原图、内置素材和玩家数据均会保留。\n\n请在 60 秒内手动发送确认指令。',
        {
          buttons: [
            [
              ['确认', '/奶酪确认素材操作 ' + token, 'input'],
              ['取消', '/奶酪取消素材操作 ' + token],
            ],
          ],
        }
      );
    }
    if (text === '取消素材操作') {
      // 旧版按钮和手动输入使用同一条无编号指令，不能据此直接取消当前请求。
      const pending = confirmations.get(identity);
      if (!pending || pending.until <= Date.now()) {
        confirmations.delete(identity);
        return sendAtText('没有待取消的素材操作。', { buttons: back });
      }
      return sendAtText(`要取消「/奶酪${pending.command}」吗？\n请核对操作后再确认取消，原有效期不变。`, {
        buttons: [
          [
            ['确认取消', '/奶酪取消素材操作 ' + pending.token],
            ['素材状态', '/奶酪素材'],
          ],
        ],
      });
    }
    const missed = text.match(/^缺失素材(?:\s*第?(\d+)页?)?$/);
    if (missed) {
      const all = [...missing].reverse();
      const buttons: Buttons = [
        [
          ['修复识梗', '/奶酪修复素材 识梗'],
          ['修复运势', '/奶酪修复素材 运势'],
        ],
        ...back,
      ];
      if (!all.length) return sendAtText('暂无缺失记录。', { buttons });
      const pages = Math.ceil(all.length / 6);
      const page = Math.max(1, Math.min(pages, Number(missed[1] || 1)));
      const paths = all.slice((page - 1) * 6, page * 6);
      const nav: Button[] = [];
      if (page > 1) nav.push(['上一页', `/奶酪缺失素材 第${page - 1}页`]);
      if (page < pages) nav.push(['下一页', `/奶酪缺失素材 第${page + 1}页`]);
      return sendCard({
        image: Pictures('missing', { data: { paths, page, pages, total: all.length } }),
        fallback: [`缺失素材 · 第 ${page}/${pages} 页`, ...paths].join('\n'),
        buttons: [nav, ...buttons],
      });
    }
    if (text === '素材' || text === '素材状态') {
      const packs = { meme: await status('meme'), luck: await status('luck') };
      const ready = keys.filter((key) => packs[key].managed && !packs[key].damaged);
      const removable: Key[] = [];
      for (const key of keys) if (await canUninstall(key)) removable.push(key);
      const damaged = keys.filter((key) => packs[key].damaged);
      const install = keys
        .filter((key) => !packs[key].managed && !packs[key].damaged)
        .map((key) => ['安装' + labels[key], '/奶酪安装素材 ' + labels[key]] as const);
      const manageButtons: Button[] = [];
      if (install.length === 2) manageButtons.push(['安装全部', '/奶酪安装素材 全部']);
      if (ready.length)
        manageButtons.push(['更新素材', '/奶酪更新素材' + (damaged.length ? ' ' + labels[ready[0]] : '')]);
      for (const key of damaged) manageButtons.push(['修复' + labels[key], '/奶酪修复素材 ' + labels[key]]);
      return showStatus(
        [],
        [
          install,
          manageButtons,
          [
            ['检查素材', '/奶酪检查素材'],
            ['修复素材', '/奶酪修复素材'],
          ],
          [
            ['缺失素材', '/奶酪缺失素材'],
            ['清理缓存', '/奶酪清理缓存'],
          ],
          removable.map((key) => ['卸载' + labels[key], '/奶酪卸载素材 ' + labels[key]] as const),
        ]
      );
    }
    const match = text.match(/^(安装|更新|检查|修复)素材\s*(全部|识梗|运势)?$/);
    if (!match || (!match[2] && match[1] === '安装'))
      return sendAtText('请指定素材包，例如\n/奶酪安装素材 识梗\n/奶酪卸载素材 运势', {
        buttons: back,
      });
    const action = match[1] as '安装' | '更新' | '检查' | '修复';
    const selected = keys.filter((k) => !match[2] || match[2] === '全部' || labels[k] === match[2]);
    if (action !== '检查')
      await sendAtText(
        '正在' + action + selected.map((k) => labels[k]).join('、') + '素材。\n完成后将自动校验。',
        { buttons: [[['素材状态', '/奶酪素材']]] }
      );
    const lines: string[] = [];
    for (const key of selected) {
      try {
        lines.push(await manage(key, action));
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        lines.push(
          labels[key] +
            action +
            '失败，' +
            (/^(缺失|素材|非受管|目录|GitHub|镜像|离线包)/.test(msg) ? msg : '请检查文件和目录权限')
        );
      }
    }
    if (action === '检查') return showStatus(lines, back);
    const play: Button[] = [];
    if (!e.IsPrivate) {
      if (selected.includes('meme')) play.push(['看图识梗', '/看图识梗']);
      if (selected.includes('luck')) play.push(['今日运势', '/今日运势']);
    }
    await showStatus(
      [],
      [
        play,
        [
          ['素材状态', '/奶酪素材'],
          ['缺失素材', '/奶酪缺失素材'],
        ],
        [['检查素材', '/奶酪检查素材']],
      ],
      lines
        .map((line) =>
          line
            .replace(/已是 v[\d.]+$/, '无需更新。')
            .replace(/未安装，跳过更新$/, '已跳过更新。')
            .replace(/已安装，可检查或更新$/, '无需重复安装。')
            .replace(/校验通过，共 \d+ 张$/, '校验通过，无需修复。')
            .replace(/未选装$/, '已跳过修复。')
            .replace(/成功 v[\d.]+ · \d+ 张$/, '完成。')
        )
        .join('\n')
    );
  });
};
