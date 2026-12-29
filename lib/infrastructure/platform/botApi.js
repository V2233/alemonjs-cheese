import { getConfigValue } from "alemonjs";

// src/infrastructure/platform/botApi.ts
function getBotAvatar(useId) {
	return `https://q.qlogo.cn/qqapp/${getConfigValue().bot_id}/${useId}/640`;
}

export { getBotAvatar };