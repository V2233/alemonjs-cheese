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
    if (options.md) markdownToPlain(format, options.md(Format.createMarkdown()).value.value, 0);
    if (options.plainHint) return format.addText('\n' + options.plainHint);
    for (const row of rows) format.addText('\n' + row.map(([, data]) => data).join(' | '));
    return format;
  }
  const md = Format.createMarkdown().addMention(user).addNewline();
  if (text) md.addText(text);
  options.md?.(md);
  format.addMarkdown(md);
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
  // QQ 文件附件无法附带原生键盘，沿用先发附件再发 Markdown 的顺序。
  if (qq && image?.length) {
    const results = await send(Format.create().addImage(image));
    if (rejected(results)) image = undefined;
    else if (results?.some((r) => r.code !== ResultCode.Ok)) return results;
    if (!active() || (image && !card.caption && !card.md && !card.buttons?.length)) return results;
  }
  const text = image?.length ? (card.caption ?? '') : card.fallback;
  const format = buildReply(user, qq, text, card, image?.length ? image : undefined);
  const results = await send(format);
  // 只有明确未投递才改用纯文本，超时或回执不明时不重发。
  if (active() && rejected(results) && (qq || image?.length)) {
    return send(buildReply(user, false, qq ? text : card.fallback, card));
  }
  return results;
}
export const sendAtText = (text: string, options?: Options) => sendCard({ fallback: text, ...options });
export const sendAtImage = (image: Buffer, options?: Options) =>
  sendCard({ image, fallback: '图片加载失败', ...options });
