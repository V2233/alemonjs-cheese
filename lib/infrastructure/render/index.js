import { EmoList, MakeEmo } from "../../features/uni_emotions/cards/emotion.js";
import App from "../../features/help/cards/help.js";
import App$1 from "../../shared/components/html_template.js";
import App$2 from "../../features/marry/cards/lover_rank.js";
import App$3 from "../../features/luck/cards/luck_history.js";
import App$4 from "../../features/luck/cards/luck_rank.js";
import App$5 from "../../features/markdown/cards/markdown.js";
import App$6 from "../../features/meme/cards/meme_qs.js";
import App$7 from "../../features/meme/cards/meme_rank.js";
import App$8 from "../../shared/components/qrcode.js";
import App$9 from "../../features/setting/cards/setting.js";
import App$10 from "../../features/luck/cards/today_luck.js";
import { compressImageFromBuffer } from "./imageProcessor.js";
import { renderCard } from "./browser.js";
import React from "react";

// src/infrastructure/render/index.tsx
const components = {
	help: App,
	setting: App$9,
	todayLuck: App$10,
	luckHistory: App$3,
	luckRank: App$4,
	loverRank: App$2,
	memeRank: App$7,
	memeQs: App$6,
	markdown: App$5,
	qrcode: App$8,
	emoList: EmoList,
	makeEmo: MakeEmo,
	htmlTemplate: App$1
};
async function Pictures(key, options, settings) {
	const component = components[key];
	const result = await renderCard(React.createElement(component, options), settings);
	return compressImageFromBuffer(result);
}

export { Pictures };