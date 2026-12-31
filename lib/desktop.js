import { saveSettings } from "./features/setting/service.js";
import index_default from "./_virtual/cheese_frontend/index.js";
import { pluginInfo } from "./package.js";
import config_default from "./app/config.js";
import { join } from "path";

// src/desktop.ts
const activate = (context) => {
	const webView = context.createSidebarWebView(context);
	context.onCommand("open.cheese", () => {
		const dir = join(pluginInfo.ROOT_PATH, "dist");
		const scriptReg = /<script.*?src="(.+?)".*?>/;
		const styleUri = context.createExtensionDir(join(dir, "assets", "index.css"));
		const scriptUri = context.createExtensionDir(join(dir, "assets", "index.js"));
		const html = index_default.replace(scriptReg, `<script type="module" crossorigin src="${scriptUri}"><\/script>`).replace("</head>", `<link rel="stylesheet" crossorigin href="${styleUri}"></head>`);
		webView.loadWebView(html);
	});
	webView.onMessage(async (data) => {
		try {
			await config_default.start();
			if (data.type === "cheese.config.save") {
				await saveSettings(JSON.parse(data.data));
				context.notification("配置保存～");
			} else if (data.type === "cheese.init") {
				const cfgs = config_default.description;
				webView.postMessage({
					type: "cheese.config",
					data: cfgs
				});
			}
		} catch (e) {
			console.error(e);
		}
	});
};

export { activate };