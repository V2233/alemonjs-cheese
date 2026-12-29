import { pluginInfo } from "../../package.js";
import { hash, missing } from "./index.js";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, unlinkSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// src/infrastructure/materials/cache.ts
const dir = join(pluginInfo.DATA_PATH, "cache", "images");
const limit = 67108864;
const maxFile = 8388608;
function entries() {
	if (!existsSync(dir)) return [];
	if (!lstatSync(dir).isDirectory()) throw Error("缓存目录异常");
	return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /^[0-9a-f]{64}\.img$/.test(e.name)).map((e) => {
		const path = join(dir, e.name);
		const { size, mtimeMs } = lstatSync(path);
		return {
			path,
			size,
			mtimeMs
		};
	}).sort((a, b) => b.mtimeMs - a.mtimeMs);
}
function cacheSize() {
	return entries().reduce((n, e) => n + e.size, 0);
}
function trimCache(clear = false) {
	let total = 0;
	for (const entry of entries()) if (clear || total + entry.size > limit) unlinkSync(entry.path);
	else total += entry.size;
}
const inflight = /* @__PURE__ */ new Map();
function downloadImage(url) {
	const id = hash(url);
	const task = inflight.get(id);
	if (task) return task;
	const next = load(url, id).finally(() => inflight.delete(id));
	inflight.set(id, next);
	return next;
}
async function load(url, id) {
	const path = join(dir, id + ".img");
	try {
		const file = lstatSync(path);
		if (file.isFile() && file.size > 0 && file.size <= maxFile && Date.now() - file.mtimeMs < 864e5) {
			const bytes = readFileSync(path);
			utimesSync(path, /* @__PURE__ */ new Date(), /* @__PURE__ */ new Date());
			return bytes;
		}
		if (file.isFile()) unlinkSync(path);
	} catch {}
	const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
	if (!res.ok || !res.body || Number(res.headers.get("content-length")) > maxFile) throw Error("素材下载失败");
	const chunks = [];
	let size = 0;
	for await (const chunk of res.body) {
		size += chunk.length;
		if (size > maxFile) throw Error("图片过大");
		chunks.push(Buffer.from(chunk));
	}
	const bytes = Buffer.concat(chunks);
	if (!size || !/^image\//i.test(res.headers.get("content-type") ?? "")) throw Error("素材格式错误");
	try {
		mkdirSync(dir, { recursive: true });
		writeFileSync(path, bytes, { flag: "wx" });
		trimCache();
	} catch {}
	return bytes;
}
async function answerImage(url, id) {
	const tag = "识梗答案/" + id;
	try {
		const target = new URL(url);
		if (!/^i[012]\.hdslb\.com$/.test(target.hostname)) throw Error();
		target.protocol = "https:";
		const data = await downloadImage(target.href);
		missing.delete(tag);
		return "data:image/jpeg;base64," + data.toString("base64");
	} catch {
		missing.add(tag);
		return join(pluginInfo.PUBLIC_PATH, "cheese.png");
	}
}

export { answerImage, cacheSize, downloadImage, trimCache };