import BlendModes from '@src/features/uni_emotions/cards/blendModes';
import Couple, { Agreement, Favor } from '@src/features/marry/cards/couple';
import MaterialCard, { MissingCard } from '@src/features/materials/cards/status';
import { EmoList, MakeEmo } from '@src/features/uni_emotions/cards/emotion';
import Help from '@src/features/help/cards/help';
import HtmlTemplate from '@src/shared/components/html_template';
import LoverRank from '@src/features/marry/cards/lover_rank';
import LuckHistory from '@src/features/luck/cards/luck_history';
import LuckRank from '@src/features/luck/cards/luck_rank';
import Markdown from '@src/features/markdown/cards/markdown';
import MemeQs from '@src/features/meme/cards/meme_qs';
import MemeRank from '@src/features/meme/cards/meme_rank';
import QRCode from '@src/shared/components/qrcode';
import Setting from '@src/features/setting/cards/setting';
import TodayLuck from '@src/features/luck/cards/today_luck';
import { compressImageFromBuffer } from '@src/infrastructure/render/imageProcessor';
import { renderCard } from './browser';
import React from 'react';

const components = {
  couple: Couple,
  agreement: Agreement,
  favor: Favor,
  materials: MaterialCard,
  missing: MissingCard,
  help: Help,
  setting: Setting,
  todayLuck: TodayLuck,
  luckHistory: LuckHistory,
  luckRank: LuckRank,
  loverRank: LoverRank,
  memeRank: MemeRank,
  memeQs: MemeQs,
  markdown: Markdown,
  qrcode: QRCode,
  blendModes: BlendModes,
  emoList: EmoList,
  makeEmo: MakeEmo,
  htmlTemplate: HtmlTemplate,
} as const;

type MyComponents = typeof components;

export async function Pictures<K extends keyof MyComponents>(
  key: K,
  options: Parameters<MyComponents[K]>[0],
  settings?: Parameters<typeof renderCard>[1]
): Promise<Buffer> {
  const component = components[key] as React.FunctionComponent<typeof options>;
  const result = await renderCard(React.createElement(component, options), settings);
  return compressImageFromBuffer(result);
}
