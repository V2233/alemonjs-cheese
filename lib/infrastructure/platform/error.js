import { sendAtText } from "./cardReply.js";

// src/infrastructure/platform/error.ts
function useErrorHandler(error) {
	return sendAtText(error instanceof Error ? error.message : error, { buttons: [[["奶酪帮助", "/奶酪帮助"]]] });
}
async function useErrorContext(callback) {
	try {
		await callback();
	} catch (error) {
		logger?.error?.("[cheese]", error);
		return useErrorHandler(error);
	}
}

export { useErrorContext, useErrorHandler };