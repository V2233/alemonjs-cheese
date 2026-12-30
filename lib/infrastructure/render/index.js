import BlendModes from "../../features/uni_emotions/cards/blendModes.js";
import Couple, { Agreement, Favor } from "../../features/marry/cards/couple.js";
import MaterialCard, { MissingCard } from "../../features/materials/cards/status.js";
import { EmoList, MakeEmo } from "../../features/uni_emotions/cards/emotion.js";
import Help from "../../features/help/cards/help.js";
import HtmlCard from "../../shared/components/html_template.js";
import LoverRank from "../../features/marry/cards/lover_rank.js";
import LuckHistory from "../../features/luck/cards/luck_history.js";
import Rank from "../../features/luck/cards/luck_rank.js";
import Markdown from "../../features/markdown/cards/markdown.js";
import MemeQs from "../../features/meme/cards/meme_qs.js";
import Rank$1 from "../../features/meme/cards/meme_rank.js";
import QRCode from "../../shared/components/qrcode.js";
import Setting from "../../features/setting/cards/setting.js";
import TodayLuck from "../../features/luck/cards/today_luck.js";
import { compressImageFromBuffer } from "./imageProcessor.js";
import { renderCard } from "./browser.js";
import React from "react";

// src/infrastructure/render/index.tsx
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
	luckRank: Rank,
	loverRank: LoverRank,
	memeRank: Rank$1,
	memeQs: MemeQs,
	markdown: Markdown,
	qrcode: QRCode,
	blendModes: BlendModes,
	emoList: EmoList,
	makeEmo: MakeEmo,
	htmlTemplate: HtmlCard
};
async function Pictures(key, options, settings) {
	const component = components[key];
	const result = await renderCard(React.createElement(component, options), settings);
	return compressImageFromBuffer(result);
}

export { Pictures };