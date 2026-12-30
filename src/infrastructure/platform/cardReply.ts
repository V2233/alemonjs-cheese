import { Format, type FormatMarkDown, ResultCode, useEvent, useMessage } from 'alemonjs';
import { markdownToPlain } from './utils';
import { buttonLayout, type Buttons } from './buttonLayout';

type Options = {
  buttons?: Buttons;
  plainHint?: string;
  md?: (md: FormatMarkDown) => FormatMarkDown;
  current?: () => boolean;
};
type Card = Options & {
  image?: Buffer | Promise<Buffer> | (() => Promise<Buffer>);
  fallback: string;
  caption?: string;
};

function buildReply(user: string, qq: boolean, text: string, options: Options, image?: Buffer) {
  const format = Format.create();
  const rows = buttonLayout(options.buttons ?? []);
  if (!qq) {
    format.addMention(user);
    if (image) format.addImage(image);
    if (text) format.addText('\n' + text);
    if (options.md) {
      format.addText('\n');
      markdownToPlain(format, options.md(Format.createMarkdown()).value.value, 0);
    }
    if (options.plainHint) return format.addText('\n\n' + options.plainHint);
    if (rows.length) {
      const lines = rows.map((row) => {
        const commands = row.map(([, data]) => data);
        const line = commands.join(' | ');
        return Array.from(line).length > 20 ? commands.join('\n') : line;
      });
      format.addText('\n\n' + lines.join('\n'));
    }
    return format;
  }
  if (image) {
    // QQ 富媒体使用同一消息的图片、普通正文和原生键盘。
    format.addImage(image);
    if (text) format.addText(text);
    if (options.md) markdownToPlain(format, options.md(Format.createMarkdown()).value.value, 0);
  } else {
    const md = Format.createMarkdown().addMention(user).addNewline();
    if (text) md.addText(text);
    options.md?.(md);
    format.addMarkdown(md);
  }
  if (rows.length) {
    const keyboard = Format.createButtonGroup();
    rows.forEach((row, index) => {
      keyboard.addRow();
      for (const [label, data, mode] of row) {
        const link = data.startsWith('https://');
        keyboard.addButton(label, data, {
          type: link ? 'link' : 'command',
          autoEnter: !link && mode !== 'input',
          style: index === 0 ? 'blue' : 'gray',
          rawData: {},
        });
      }
    });
    format.addButtonGroup(keyboard);
  }
  return format;
}

export async function sendCard(card: Card) {
  const [event] = useEvent();
  const [message] = useMessage();
  const { Platform, UserId, MessageId } = event.current;
  return deliverCard(card, UserId, Platform === 'qq-bot', (format) =>
    message.send({ format, replyId: MessageId })
  );
}

type Delivery = ReturnType<ReturnType<typeof useMessage>[0]['send']>;
function rejected(results: Awaited<Delivery>) {
  const result = results?.length === 1 ? results[0] : undefined;
  if (!result || result.code === ResultCode.Ok) return false;
  const media = result.media;
  return (
    media?.stage === 'prepare' ||
    (media && 'rejectedBeforeDelivery' in media && media.rejectedBeforeDelivery === true) ||
    result.message === '媒体上传失败'
  );
}

export async function deliverCard(card: Card, user: string, qq: boolean, send: (format: Format) => Delivery) {
  const active = () => !card.current || card.current();
  let image: Buffer | undefined;
  if (card.image) {
    try {
      image = await (typeof card.image === 'function' ? card.image() : card.image);
    } catch (error) {
      logger?.warn?.('[cheese] 图片生成失败', error instanceof Error ? error.message : '');
    }
  }
  if (!active()) return;
  const hasImage = !!image?.length;
  const fallback =
    card.caption && !card.fallback.includes(card.caption)
      ? card.caption + '\n' + card.fallback
      : card.fallback;
  const text = hasImage ? (card.caption ?? '') : fallback;
  const results = await send(buildReply(user, qq, text, card, hasImage ? image : undefined));
  // 只有明确未投递才降级，超时或不明回执不重发。
  if (!active() || !rejected(results)) return results;
  if (qq && hasImage) {
    if (
      ['MESSAGE_COMBINATION_UNSUPPORTED', 'MEDIA_QUOTA_EXCEEDED', 'MEDIA_USAGE_UNSUPPORTED'].includes(
        results[0].media?.reason ?? ''
      )
    ) {
      // 平台明确拒绝组合时仍保留原图，操作改为文字提示。
      const plain = await send(buildReply(user, false, text, card, image));
      if (!active() || !rejected(plain)) return plain;
    }
    const retry = await send(buildReply(user, true, fallback, card));
    if (!active() || !rejected(retry)) return retry;
  }
  if (qq || hasImage) return send(buildReply(user, false, fallback, card));
  return results;
}
export const sendAtText = (text: string, options?: Options) => sendCard({ fallback: text, ...options });
export const sendAtImage = (image: Buffer, options?: Options) =>
  sendCard({ image, fallback: '图片加载失败', ...options });
