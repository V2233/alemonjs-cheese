import { storage } from "../storage/files.js";
import { absent, legacyFiles } from "../storage/legacy.js";
import { pluginInfo } from "../../package.js";
import materials_default from "../../public/materials.js";
import { builtin } from "./builtin.js";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";

// src/infrastructure/materials/index.ts
const labels = {
	meme: "识梗",
	luck: "运势"
};
const base = materials_default;
const oldRoot = join(pluginInfo.DATA_PATH, "materials");
let root = oldRoot;
const missing = /* @__PURE__ */ new Set();
function invalidate(key) {
	for (const name of missing) if (name.startsWith(labels[key] + "/")) missing.delete(name);
}
const hash = (data) => createHash("sha256").update(data).digest("hex");
const legacy = (key) => join(pluginInfo.PUBLIC_PATH, "apps", key === "meme" ? "geng/question" : "luck/luckySign");
const installed = (key) => join(root, key);
function fileKey(path) {
	return relative(storage().root, path).split(sep).join("/");
}
function reader(path) {
	return path.startsWith(root + sep) ? {
		io: storage().store,
		path: fileKey(path)
	} : {
		io: legacyFiles,
		path
	};
}
async function localFile(path, limit) {
	const { io, path: id } = reader(path);
	const info = await io.stat(id);
	if (!info.isFile() || info.size > limit) throw Error("素材文件异常");
	return io.readFile(id);
}
async function initMaterials() {
	const files = storage();
	await files.store.mkdir("materials");
	root = join(files.root, "materials");
	for (const key of ["meme", "luck"]) {
		const dir = "materials/" + key;
		if (!await files.store.exists(dir) && await files.store.exists(dir + ".previous")) await files.store.rename(dir + ".previous", dir);
	}
}
function parseManifest(key, raw) {
	if (raw.length > 16e4) throw Error("清单过大");
	const m = JSON.parse(raw);
	const files = Object.keys(base[key].files);
	if (m.key !== key || !Number.isSafeInteger(m.version) || m.version < 1 || Object.keys(m.files).length !== files.length) throw Error("素材包版本或数量不符");
	let total = 0;
	for (const name of files) {
		const entry = m.files[name];
		if (!entry || !Number.isSafeInteger(entry.size) || entry.size <= 0 || entry.size > 8388608 || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw Error("素材索引不匹配");
		total += entry.size;
	}
	if (total > 134217728) throw Error("素材包过大");
	if (m.version === 1 && !same(m, base[key])) throw Error("基础版本校验失败");
	return m;
}
function same(a, b) {
	return a.version === b.version && Object.keys(a.files).every((n) => a.files[n].sha256 === b.files[n]?.sha256 && a.files[n].size === b.files[n]?.size);
}
function verifyBytes(key, name, bytes, manifest) {
	const expected = manifest.files[name];
	const type = bytes.toString("hex", 0, 4);
	if (!expected || bytes.length !== expected.size || hash(bytes) !== expected.sha256 || !(key === "luck" ? type === "47494638" : type.startsWith("ffd8ff") || type === "89504e47")) throw Error("素材损坏 " + name);
}
async function activeDir(key) {
	const { store } = storage();
	const path = "materials/" + key;
	let incomplete;
	if (await store.exists(path)) {
		const names = await store.readdir(path);
		if (names.some((n) => ![
			"files",
			"alternate",
			".cheese"
		].includes(n))) return installed(key);
		if (names.includes(".cheese")) incomplete = installed(key);
	}
	if (root === oldRoot || await store.exists(path + ".retired")) return incomplete;
	const old = join(oldRoot, key);
	if (await legacyFiles.exists(old)) return old;
	if (await legacyFiles.exists(old + ".previous")) return old + ".previous";
	return incomplete;
}
async function current(key, dir) {
	const raw = (await localFile(join(dir, "materials.json"), 16e4)).toString();
	const manifest = parseManifest(key, raw);
	const slot = JSON.parse(raw).slot === "alternate" ? "alternate" : "files";
	return {
		manifest,
		slot,
		folder: join(dir, slot)
	};
}
async function namesAt(dir) {
	const { io, path } = reader(dir);
	return await io.readdir(path).catch(absent) ?? [];
}
async function originals(key) {
	const names = new Set(key === "meme" ? builtin.keys() : []);
	for (const name of await namesAt(legacy(key))) names.add(name);
	return [...names].filter((name) => Object.hasOwn(base[key].files, name));
}
async function original(key, name) {
	const path = join(legacy(key), name);
	const bytes = (key === "meme" ? builtin.get(name) : void 0) ?? await localFile(path, base[key].files[name].size);
	verifyBytes(key, name, bytes, base[key]);
	return {
		path,
		bytes
	};
}
async function catalogue(key) {
	const dir = await activeDir(key);
	const pack = dir ? await current(key, dir).catch(() => void 0) : void 0;
	const names = new Set(await originals(key));
	const installedNames = new Set(pack ? await namesAt(pack.folder) : []);
	for (const name of installedNames) if (Object.hasOwn(base[key].files, name)) names.add(name);
	return {
		pack,
		damaged: !!dir && (!pack || Object.keys(pack.manifest.files).some((name) => !installedNames.has(name) || missing.has(labels[key] + "/" + name))),
		names: [...names]
	};
}
async function resolveMaterial(key, name, source) {
	if (!Object.hasOwn(base[key].files, name)) return;
	const { pack, names } = source ?? await catalogue(key);
	const tag = labels[key] + "/" + name;
	if (pack) try {
		const path = join(pack.folder, name);
		const bytes = await localFile(path, pack.manifest.files[name].size);
		verifyBytes(key, name, bytes, pack.manifest);
		missing.delete(tag);
		return {
			path,
			bytes
		};
	} catch {
		missing.add(tag);
	}
	try {
		const data = await original(key, name);
		if (!pack) missing.delete(tag);
		return data;
	} catch {
		if (pack || key === "meme" || names.includes(name)) missing.add(tag);
	}
}
async function status(key) {
	const { pack, names, damaged } = await catalogue(key);
	const m = pack?.manifest;
	const count = names.length;
	const total = Object.keys(base[key].files).length;
	const source = damaged ? "需要修复" : m ? "已安装 v" + m.version : count === total ? "旧版完整" : count ? "内置或旧版" : "未安装";
	return {
		title: labels[key],
		damaged,
		managed: !!m,
		source,
		count,
		total,
		mb: (Object.values(m?.files ?? base[key].files).reduce((sum, f) => sum + f.size, 0) / 1048576).toFixed(2)
	};
}

export { activeDir, base, catalogue, current, fileKey, hash, initMaterials, installed, invalidate, labels, legacy, localFile, missing, oldRoot, original, originals, parseManifest, reader, resolveMaterial, root, same, status, verifyBytes };