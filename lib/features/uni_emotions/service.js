import { pluginInfo } from "../../package.js";
import { createMD5 } from "../../shared/utils/index.js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// src/features/uni_emotions/service.ts
const cachePath = join(pluginInfo.DATA_PATH, "assets", "cache");
if (!existsSync(cachePath)) mkdirSync(cachePath, { recursive: true });
const maskDataPath = join(pluginInfo.DATA_PATH, "maskDB.json");
if (!existsSync(maskDataPath)) writeFileSync(maskDataPath, JSON.stringify([]), "utf-8");
let pngsList = JSON.parse(readFileSync(maskDataPath, "utf8"));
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
		method: "POST",
		headers,
		body: params.toString()
	})).json();
	pngsList = result.code == 200 ? result.data : [];
	writeFileSync(maskDataPath, JSON.stringify(pngsList), "utf8");
};
async function cacheMask(buffer) {
	const path = join(cachePath, await createMD5(buffer) + ".png");
	if (!existsSync(path)) writeFileSync(path, buffer);
	return "data:image/png;base64," + buffer.toString("base64");
}

export { cacheMask, pngsList, reqPngList };