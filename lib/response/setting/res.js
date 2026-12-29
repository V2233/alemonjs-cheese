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
		const show = () => {
			const data = config_default.description;
			return sendCard({
				image: Pictures("setting", { data }),
				buttons: [[["查看设置", "奶酪设置"], ["奶酪帮助", "奶酪帮助"]]],
				fallback: data.flatMap((group) => group.value.map((prop) => prop.title + " · " + prop.desc)).join("\n")
			});
		};
		if (!txt) {
			await show();
			next();
			return;
		}
		if (!event.current.IsMaster) {
			await sendAtText("请找主人进行设置~");
			next();
			return;
		}
		const field = config_default.description.flatMap((group) => group.value.map((prop) => ({
			group: group.key,
			...prop
		}))).find((prop) => txt.startsWith(prop.title));
		if (!field) await sendAtText("未找到关键字，请重新设置!");
		else {
			const raw = txt.slice(field.title.length);
			if (raw) config_default.setConfig(updateSetting(field.group, field.prop, raw), [field.prop], field.group);
		}
		await sleep(500);
		await show();
	});
};

export { res_default as default };