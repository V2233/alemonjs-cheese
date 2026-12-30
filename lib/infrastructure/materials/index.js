import { pluginInfo } from "../../package.js";
import { existsSync, lstatSync, readFileSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

// src/infrastructure/materials/index.ts
const labels = {
	meme: "识梗",
	luck: "运势"
};
const base = JSON.parse(readFileSync(join(pluginInfo.PUBLIC_PATH, "materials.json"), "utf8"));
const root = join(pluginInfo.DATA_PATH, "materials");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const legacy = (key) => join(pluginInfo.PUBLIC_PATH, "apps", key === "meme" ? "geng/question" : "luck/luckySign");
const installed = (key) => join(root, key);
const missing = /* @__PURE__ */ new Set();
const loaded = /* @__PURE__ */ new Map();
function invalidate(key) {
	loaded.delete(key);
	for (const name of missing) if (name.startsWith(labels[key] + "/")) missing.delete(name);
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
function current(key, refresh = false) {
	if (refresh) loaded.delete(key);
	const dir = installed(key);
	if (!existsSync(dir) && existsSync(dir + ".previous")) try {
		renameSync(dir + ".previous", dir);
	} catch {
		return;
	}
	if (!existsSync(dir)) return;
	if (!loaded.has(key)) try {
		loaded.set(key, parseManifest(key, readFileSync(join(dir, "materials.json"), "utf8")));
	} catch {
		return;
	}
	return loaded.get(key);
}
function verifyBytes(key, name, bytes, manifest) {
	const expected = manifest.files[name];
	const type = bytes.toString("hex", 0, 4);
	if (!expected || bytes.length !== expected.size || hash(bytes) !== expected.sha256 || !(key === "luck" ? type === "47494638" : type.startsWith("ffd8ff") || type === "89504e47")) throw Error("素材损坏 " + name);
}
function resolveMaterial(key, name) {
	if (!Object.hasOwn(base[key].files, name)) return;
	const m = current(key);
	const id = labels[key] + "/" + name;
	const paths = [];
	if (m) paths.push([join(installed(key), "files", name), m]);
	paths.push([join(legacy(key), name), base[key]]);
	for (const [path, pack] of paths) try {
		const file = lstatSync(path);
		if (!file.isFile() || file.size !== pack.files[name].size) continue;
		verifyBytes(key, name, readFileSync(path), pack);
		missing.delete(id);
		return path;
	} catch {
		continue;
	}
	if (m || key === "meme" || existsSync(join(legacy(key), name))) missing.add(id);
}
function available(key) {
	const names = /* @__PURE__ */ new Set();
	for (const path of [legacy(key), ...current(key) ? [join(installed(key), "files")] : []]) try {
		for (const name of readdirSync(path)) if (Object.hasOwn(base[key].files, name)) names.add(name);
	} catch {
		continue;
	}
	return [...names];
}
function status(key) {
	const m = current(key, true);
	let damaged = !m && existsSync(installed(key));
	if (m) try {
		const files = new Set(readdirSync(join(installed(key), "files"), { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => entry.name));
		damaged = Object.keys(m.files).some((name) => !files.has(name) || missing.has(labels[key] + "/" + name));
	} catch {
		damaged = true;
	}
	const count = available(key).length;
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

export { available, base, current, hash, installed, invalidate, labels, legacy, missing, parseManifest, resolveMaterial, root, same, status, verifyBytes };