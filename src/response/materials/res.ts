import { randomUUID } from 'node:crypto';
import { useEvent } from 'alemonjs';
import { sendCard, sendAtText } from '@src/infrastructure/platform/send';
import { useErrorContext } from '@src/infrastructure/platform/error';
import type { Buttons } from '@src/infrastructure/platform/buttonLayout';
import { Pictures } from '@src/infrastructure/render/index';
import { labels, status, missing, type Key } from '@src/infrastructure/materials/index';
import { busy, manage } from '@src/infrastructure/materials/installer';
import { cacheSize, trimCache } from '@src/infrastructure/materials/cache';

const keys: Key[] = ['meme', 'luck'];
const back: Buttons = [
  [
    ['素材状态', '/奶酪素材'],
    ['检查素材', '/奶酪检查素材'],
  ],
];
function showStatus(results: string[], buttons: Buttons) {
  const packs = keys.map((key) => ({ ...status(key), ...(busy(key) ? { source: '处理中' } : {}) }));
  const data = { packs, cache: (cacheSize() / 1048576).toFixed(2), missing: missing.size, results };
  return sendCard({
    image: Pictures('materials', { data }),
    fallback: [
      ...results,
      ...packs.map((p) => p.title + ' ' + p.source + ' ' + p.count + '/' + p.total + ' 张'),
      '缓存 ' + data.cache + ' MiB · 缺失 ' + data.missing + ' 条',
    ].join('\n'),
    buttons,
  });
}
const confirmations = new Map<string, { command: string; until: number; token: string }>();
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
        trimCache(true);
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
    if (text === '缺失素材') {
      const list = [...missing];
      return sendAtText(
        list.length ? '最近缺失 ' + list.length + ' 项\n' + list.slice(-20).join('\n') : '暂无缺失记录。',
        {
          buttons: [
            [
              ['修复识梗', '/奶酪修复素材 识梗'],
              ['修复运势', '/奶酪修复素材 运势'],
            ],
            ...back,
          ],
        }
      );
    }
    if (text === '素材' || text === '素材状态') {
      return showStatus(
        [],
        [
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
          [
            ['缺失素材', '/奶酪缺失素材'],
            ['清理缓存', '/奶酪清理缓存'],
          ],
          [
            ['卸载识梗', '/奶酪卸载素材 识梗'],
            ['卸载运势', '/奶酪卸载素材 运势'],
          ],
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
    await showStatus(lines, back);
  });
};
