import { closeStores } from "../infrastructure/storage/sqlite.js";
import { closeRenderer } from "../infrastructure/render/browser.js";
import { name } from "../package2.js";
import { cancelTask, scheduleTask } from "./tasks.js";
import { reopenMarryStore } from "../features/marry/service/marriage.js";
import { reopenMemeStore } from "../features/meme/store.js";
import { reopenLuckStore, resetExpiredTested } from "../features/luck/store.js";
import { disposeGames } from "../features/meme/service.js";
import config_default from "./config.js";
import { getConfig } from "alemonjs";

// src/app/lifecycle.ts
const lifecycle = {
	onCreated() {
		reopenLuckStore();
		reopenMemeStore();
		reopenMarryStore();
		config_default.start();
		scheduleTask("reset-luck-tested", resetExpiredTested);
		const APP_NAME = name;
		const botConfig = getConfig();
		logger.info(`[${APP_NAME}]在线管理地址：http://127.0.0.1:${botConfig.value?.serverPort || 17187}/apps/${APP_NAME}`);
		if (!botConfig.value?.serverPort) logger.warn(`[${APP_NAME}]未在 alemon.config.yaml中配置 serverPort ，网页可能无法访问！`);
		logger.info(`[${APP_NAME}] Loaded successfully!`);
	},
	async onDispose() {
		cancelTask("reset-luck-tested");
		disposeGames();
		closeStores();
		await Promise.all([config_default.dispose(), closeRenderer()]);
	}
};

export { lifecycle };