import { markdownToPlain } from "./utils.js";
import { buttonLayout } from "./buttonLayout.js";
import { Format, ResultCode, useEvent, useMessage } from "alemonjs";

// src/infrastructure/platform/cardReply.ts
function buildReply(user, qq, text, options, image) {
	const format = Format.create();
	const rows = buttonLayout(options.buttons ?? []);
	if (!qq) {
		format.addMention(user);
		if (image) format.addImage(image);
		if (text) format.addText("\n" + text);
		if (options.md) markdownToPlain(format, options.md(Format.createMarkdown()).value.value, 0);
		if (options.plainHint) return format.addText("\n" + options.plainHint);
		for (const row of rows) format.addText("\n" + row.map(([, data]) => data).join(" | "));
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
				const link = data.startsWith("https://");
				keyboard.addButton(label, data, {
					type: link ? "link" : "command",
					autoEnter: !link && mode !== "input",
					style: index === 0 ? "blue" : "gray",
					rawData: {}
				});
			}
		});
		format.addButtonGroup(keyboard);
	}
	return format;
}
async function sendCard(card) {
	const [event] = useEvent();
	const [message] = useMessage();
	const { Platform, UserId, MessageId } = event.current;
	return deliverCard(card, UserId, Platform === "qq-bot", (format) => message.send({
		format,
		replyId: MessageId
	}));
}
function rejected(results) {
	const result = results?.length === 1 ? results[0] : void 0;
	if (!result || result.code === ResultCode.Ok) return false;
	const media = result.media;
	return media?.stage === "prepare" || media && "rejectedBeforeDelivery" in media && media.rejectedBeforeDelivery === true || result.message === "媒体上传失败";
}
async function deliverCard(card, user, qq, send) {
	const active = () => !card.current || card.current();
	let image;
	if (card.image) try {
		image = await (typeof card.image === "function" ? card.image() : card.image);
	} catch (error) {
		logger?.warn?.("[cheese] 图片生成失败", error instanceof Error ? error.message : "");
	}
	if (!active()) return;
	if (qq && image?.length) {
		const results = await send(Format.create().addImage(image));
		if (rejected(results)) image = void 0;
		else if (results?.some((r) => r.code !== ResultCode.Ok)) return results;
		if (!active() || image && !card.caption && !card.md && !card.buttons?.length) return results;
	}
	const text = image?.length ? card.caption ?? "" : card.fallback;
	const results = await send(buildReply(user, qq, text, card, image?.length ? image : void 0));
	if (active() && rejected(results) && (qq || image?.length)) return send(buildReply(user, false, qq ? text : card.fallback, card));
	return results;
}
const sendAtText = (text, options) => sendCard({
	fallback: text,
	...options
});
const sendAtImage = (image, options) => sendCard({
	image,
	fallback: "图片加载失败",
	...options
});

export { deliverCard, sendAtImage, sendAtText, sendCard };