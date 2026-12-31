import { useErrorContext } from "../../infrastructure/platform/error.js";
import "../../infrastructure/platform/send.js";
import { sendCard } from "../../infrastructure/platform/cardReply.js";
import { Pictures } from "../../infrastructure/render/index.js";
import test_default from "../../_virtual/cheese_public/apps/md/test.js";
import config_default from "../../app/config.js";
import { toMarkdown, toMermaid } from "../../features/markdown/service.js";
import { useEvent } from "alemonjs";

// src/response/markdown/res.ts
var res_default = async () => {
	const [event, next] = useEvent({ selects: ["message.create", "private.message.create"] });
	if (!event.match.selects) {
		next();
		return;
	}
	await useErrorContext(async () => {
		const match = event.current.MessageText.match(/^(?:\/|#)?(md|mm)([\s\S]*)$/);
		if (!match) return next();
		const markdown = match[1] === "md";
		const content = match[2];
		await sendCard({
			image: async () => {
				const avatar = event.current.UserAvatar || "";
				if (markdown) return Pictures("markdown", { data: {
					html: await toMarkdown(content || "## Markdown 示例\n\n用 **粗体** 标出重点，用 `行内代码` 展示指令。\n\n- 发送 `/md` 后接 Markdown 正文\n- 发送 `/mm` 后接 Mermaid 流程图代码\n\n### 奶酪小菜单\n\n| 指令 | 用途 |\n| --- | --- |\n| /奶酪帮助 | 打开功能导航 |\n| /今日运势 | 抽取今日签文 |\n| /看图识梗 | 发起群聊抢答 |\n\n### 代码块\n\n```yaml\napps:\n  - alemonjs-cheese\n```\n"),
					avatar
				} });
				const text = content || "graph\n   accTitle: My title here\n   accDescr: My description here\n   A-->B";
				if (!config_default.getConfig("mermaid").use_theme) return toMermaid(text, "png");
				return Pictures("htmlTemplate", { data: {
					title: "流程图",
					html: await toMermaid(text, "svg"),
					avatar,
					style: {
						display: "flex",
						justifyContent: "center"
					}
				} });
			},
			fallback: markdown ? "排版失败。\n请检查 Markdown 内容后重试。" : "流程图生成失败。\n请检查 Mermaid 语法后重试。",
			buttons: [[["排版示例", "md"], ["图表示例", "mm"]], [[
				"继续排版",
				"/md ",
				"input"
			], ["工具帮助", "/奶酪帮助 工具"]]]
		});
	});
};

export { res_default as default };