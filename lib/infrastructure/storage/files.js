import { legacyFiles } from "./legacy.js";
import { pluginInfo } from "../../package.js";
import { createFileStore } from "@alemonjs/db";
import { getConfigValue } from "alemonjs";
import { randomUUID } from "node:crypto";
import { isAbsolute, join, normalize, resolve, sep } from "node:path";

// src/infrastructure/storage/files.ts
const name = "alemonjs-cheese";
function bind() {
	const cfg = getConfigValue();
	const dir = (cfg?.db || cfg?.["@alemonjs/db"])?.filesDir || "data/files";
	return {
		store: createFileStore(name),
		root: resolve(dir, name)
	};
}
let binding;
function storage() {
	return binding ??= bind();
}
function resetStorage() {
	binding = void 0;
}
async function writeAtomic(path, data, options = {}) {
	const { store } = storage();
	const { expected, tempPrefix = path } = options;
	const tmp = tempPrefix + "." + randomUUID() + ".tmp";
	try {
		await store.writeFile(tmp, data);
		if (expected !== void 0) {
			if ((await store.exists(path) ? await store.readFile(path, "utf8") : null) !== expected) throw Error(path + " 已被修改，请重新加载后再试");
		}
		await store.rename(tmp, path);
	} catch (error) {
		await store.unlink(tmp).catch(() => {});
		throw error;
	}
}
async function initialText(path, fallback) {
	const { store } = storage();
	if (await store.exists(path)) return {
		text: await store.readFile(path, "utf8"),
		fresh: false
	};
	const legacy = join(pluginInfo.DATA_PATH, path);
	try {
		return {
			text: (await legacyFiles.readFile(legacy)).toString("utf8"),
			fresh: true
		};
	} catch (error) {
		if (error.code !== "ENOENT") throw error;
		return {
			text: fallback,
			fresh: true
		};
	}
}
async function helpLogo(value) {
	if (!value || /^https?:/i.test(value) || isAbsolute(value)) return value;
	const path = normalize(value).split(sep).join("/");
	const { store, root } = storage();
	if (await store.exists(path)) return join(root, path);
	const old = join(pluginInfo.DATA_PATH, path);
	return await legacyFiles.exists(old) ? old : void 0;
}

export { helpLogo, initialText, resetStorage, storage, writeAtomic };