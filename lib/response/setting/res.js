import { settingPages } from "../../features/setting/pages.js";
import { updateSetting } from "../../features/setting/service.js";
import { useErrorContext } from "../../infrastructure/platform/error.js";
import "../../infrastructure/platform/send.js";
import { Pictures } from "../../infrastructure/render/index.js";
import { sendAtText, sendCard } from "../../infrastructure/platform/cardReply.js";
import config_default from "../../app/config.js";
import { sleep } from "../../shared/utils/index.js";
import { useEvent } from "alemonjs";

// src/response/setting/res.ts
var res_default = async () => {
	const [event, next] = useEvent({ selects: ["message.create", "private.message.create"] });
	if (!event.match.selects) {
		next();
		return;
	}
	await useErrorContext(async () => {
		const txt = event.current.MessageText.replace(/.*奶酪设置/, "");
		const pages = settingPages(config_default.description);
		const show = (page, changed) => {
			const data = config_default.description;
			const selected = settingPages(data).find((p) => p.name === page);
			const links = pages.map((p) => [p.name, p.command]);
			return sendCard({
				image: Pictures("setting", {
					data,
					page,
					changed
				}),
				caption: changed ? "设置已保存 ✓" : void 0,
				buttons: [
					links.slice(0, 3),
					links.slice(3),
					[["设置目录", "/奶酪设置"], ["奶酪帮助", "奶酪帮助"]]
				],
				fallback: (changed ? "设置已保存 ✓\n" : "") + (selected ? selected.group.value.map((p) => p.title + "\n" + p.desc) : pages.map((p) => p.command)).join(selected ? "\n\n" : "\n")
			});
		};
		const requested = pages.find((p) => p.name === txt.trim());
		if (!txt.trim() || requested) {
			await show(requested?.name);
			next();
			return;
		}
		if (!event.current.IsMaster) {
			await sendAtText("请找主人进行设置~", { buttons: [[["设置目录", "/奶酪设置"]]] });
			next();
			return;
		}
		const field = config_default.description.flatMap((group) => group.value.map((prop) => ({
			group: group.key,
			...prop
		}))).find((prop) => txt.startsWith(prop.title));
		if (!field) return sendAtText("未找到设置项，请查看设置目录。", { buttons: [[["设置目录", "/奶酪设置"]]] });
		const raw = txt.slice(field.title.length);
		if (raw) await config_default.setConfig(updateSetting(field.group, field.prop, raw), [field.prop], field.group);
		await sleep(500);
		await show(pages.find((p) => p.group.value.some((v) => v.prop === field.prop && p.group.key === field.group))?.name, raw ? field.prop : void 0);
	});
};

export { res_default as default };