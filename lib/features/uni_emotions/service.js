import { initialText, writeAtomic } from "../../infrastructure/storage/files.js";

// src/features/uni_emotions/service.ts
const path = "maskDB.json";
async function initPngList() {
	const { text, fresh } = await initialText(path, "[]");
	if (fresh) await writeAtomic(path, text, { expected: null });
}
let pending = Promise.resolve();
const finishPngWrites = () => pending;
/**
* 获取png列表
*/
const reqPngList = async (keyword = "星星", pageNo = 0, pageSize = 10) => {
	const url = "https://api.soutushenqi.com/api/v1/avoid_cut/list";
	const headers = {
		"Content-Type": "application/x-www-form-urlencoded",
		"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"
	};
	const params = new URLSearchParams({
		product_id: "53",
		version_code: "1353",
		loose: "false",
		page: "" + pageNo,
		page_size: "" + pageSize,
		search_word: keyword,
		scene_type: "13",
		sort_type: "-1",
		is_large_scale: "-1",
		sign: "C2BF293219CCE23A63E24CBFC4BCEF40"
	});
	const result = await (await fetch(url, {
		signal: AbortSignal.timeout(1e4),
		method: "POST",
		headers,
		body: params.toString()
	})).json();
	return result.code == 200 && Array.isArray(result.data) ? result.data : [];
};
function savePngList(list) {
	const task = pending.then(() => writeAtomic(path, JSON.stringify(list)));
	pending = task.catch(() => {});
	return task;
}
async function cacheMask(buffer) {
	return "data:image/png;base64," + buffer.toString("base64");
}

export { cacheMask, finishPngWrites, initPngList, reqPngList, savePngList };