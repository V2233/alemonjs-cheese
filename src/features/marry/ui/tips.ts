import type { FormatMarkDown } from 'alemonjs';
import type { Buttons } from '@src/infrastructure/platform/buttonLayout';

export const marriageButtons: Buttons = [
  [
    ['我对象呢', '我对象呢'],
    ['亲密排行', '亲密排行'],
  ],
  [
    ['娶群友', '娶群友', 'input'],
    ['抢群友@', '抢群友', 'input'],
    ['强娶@', '强娶', 'input'],
  ],
  [
    ['老婆亲亲', '老婆亲亲', 'input'],
    ['闹离婚', '闹离婚', 'input'],
  ],
];
export const favorButtons: Buttons = [
  [
    ['老婆亲亲', '老婆亲亲', 'input'],
    ['老婆羞羞', '老婆羞羞', 'input'],
    ['老婆买买', '老婆买买', 'input'],
  ],
  [
    ['老婆做饭', '老婆做饭', 'input'],
    ['老婆打你', '老婆打你', 'input'],
  ],
  ...marriageButtons,
];
export function withFavorTip(fmd: FormatMarkDown, favor: number) {
  return fmd
    .addNewline()
    .addText(
      `当前亲密值：${favor.toFixed(2)}\n\n亲亲  +0.2～0.5\n羞羞  +0.4～0.7\n买买  +0.6～0.9\n做饭  减少 0～0.5\n打你  清零`
    );
}
