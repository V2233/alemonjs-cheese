import { storage, writeAtomic } from "../storage/files.js";
import { absent, legacyCache } from "../storage/legacy.js";
import _lvy_asset_17_default from "../../_virtual/_lvy-asset_17.js";
import { hash, missing } from "./index.js";

// src/infrastructure/materials/cache.ts
const dir = "cache/remote";
const limit = 67108864;
const maxFile = 8388608;
const ttl = 864e5;
async function stopCache() {
	generation++;
	inflight.clear();
	await writes;
}
function backends() {
	const { store } = storage();
	return [{
		readdir: () => store.readdir(dir),
		stat: (name) => store.stat(dir + "/" + name),
		readFile: (name) => store.readFile(dir + "/" + name),
		unlink: (name) => store.unlink(dir + "/" + name)
	}, legacyCache];
}
function skipUnsafeEntry(error) {
	if (error instanceof Error && error.message.includes("不允许链接")) return;
	return absent(error);
}
async function entries() {
	const result = [];
	for (const backend of backends()) {
		const list = await backend.readdir().catch(absent) ?? [];
		for (let i = 0; i < list.length; i += 16) await Promise.all(list.slice(i, i + 16).map(async (name) => {
			if (!/^[0-9a-f]{64}\.img$/.test(name)) return;
			const info = await backend.stat(name).catch(skipUnsafeEntry);
			if (info?.isFile()) result.push({
				size: info.size,
				used: Math.max(info.atimeMs, info.mtimeMs),
				remove: () => backend.unlink(name).catch(absent)
			});
		}));
	}
	return result.sort((a, b) => b.used - a.used);
}
async function cacheSize() {
	return (await entries()).reduce((n, e) => n + e.size, 0);
}
async function trim(clear) {
	let total = 0;
	for (const entry of await entries()) if (clear || !entry.size || entry.size > maxFile || Date.now() - entry.used >= ttl || total + entry.size > limit) await entry.remove();
	else total += entry.size;
}
let writes = Promise.resolve();
let generation = 0;
let clearing = Promise.resolve();
function enqueue(job) {
	const task = writes.then(job);
	writes = task.catch(() => {});
	return task;
}
function trimCache(clear = false) {
	if (clear) {
		generation++;
		inflight.clear();
		const task = enqueue(() => trim(true));
		clearing = writes;
		return task;
	}
	return enqueue(() => trim(false));
}
const inflight = /* @__PURE__ */ new Map();
function downloadImage(url) {
	const id = hash(url);
	const task = inflight.get(id);
	if (task) return task;
	const next = load(url, id, generation).finally(() => {
		if (inflight.get(id) === next) inflight.delete(id);
	});
	inflight.set(id, next);
	return next;
}
async function cached(name) {
	for (const backend of backends()) {
		const info = await backend.stat(name).catch(skipUnsafeEntry);
		if (!info?.isFile() || !info.size || info.size > maxFile || Date.now() - Math.max(info.atimeMs, info.mtimeMs) >= ttl) continue;
		const bytes = await backend.readFile(name);
		if (bytes.length === info.size) return bytes;
	}
}
async function load(url, id, version) {
	const name = id + ".img";
	try {
		await clearing;
		const hit = version === generation ? await cached(name) : void 0;
		if (hit) return hit;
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
	await enqueue(async () => {
		if (version !== generation) return;
		await writeAtomic(dir + "/" + name, bytes);
		await trim(false);
	}).catch(() => {});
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
		return _lvy_asset_17_default;
	}
}

export { answerImage, cacheSize, downloadImage, stopCache, trimCache };