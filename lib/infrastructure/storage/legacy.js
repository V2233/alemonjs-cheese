import { pluginInfo } from "../../package.js";
import { lstat, readFile, readdir, unlink, utimes } from "node:fs/promises";
import { join, relative, sep } from "node:path";

// src/infrastructure/storage/legacy.ts
function absent(error) {
	if (error.code !== "ENOENT") throw error;
}
async function inspect(path) {
	const root = [pluginInfo.DATA_PATH, pluginInfo.PUBLIC_PATH].find((base) => path.startsWith(base + sep));
	if (!root) throw Error("旧版路径异常");
	const base = await lstat(root);
	if (base.isSymbolicLink() || !base.isDirectory()) throw Error("旧版目录异常");
	let current = root;
	const parts = relative(root, path).split(sep);
	if (parts.includes("..")) throw Error("旧版路径异常");
	for (const part of parts) {
		current = join(current, part);
		const info = await lstat(current);
		if (info.isSymbolicLink() || info.isFile() && info.nlink > 1) throw Error("旧版文件不允许链接");
		if (current === path) return info;
		if (!info.isDirectory()) throw Error("旧版目录异常");
	}
	throw Error("旧版路径异常");
}
const legacyFiles = {
	stat: inspect,
	async exists(path) {
		return !!await inspect(path).catch(absent);
	},
	async readdir(path) {
		await inspect(path);
		return readdir(path);
	},
	async readFile(path) {
		if (!(await inspect(path)).isFile()) throw Error("旧版文件异常");
		return readFile(path);
	}
};
const images = join(pluginInfo.DATA_PATH, "cache", "images");
function imagePath(name) {
	if (!/^[0-9a-f]{64}\.img$/.test(name)) throw Error("旧缓存文件名异常");
	return join(images, name);
}
const legacyCache = {
	readdir: () => legacyFiles.readdir(images),
	stat: (name) => inspect(imagePath(name)),
	async readFile(name) {
		const path = imagePath(name);
		const bytes = await legacyFiles.readFile(path);
		await utimes(path, /* @__PURE__ */ new Date(), /* @__PURE__ */ new Date()).catch(() => {});
		return bytes;
	},
	async unlink(name) {
		const path = imagePath(name);
		if ((await inspect(path)).isFile()) await unlink(path);
	}
};

export { absent, legacyCache, legacyFiles };