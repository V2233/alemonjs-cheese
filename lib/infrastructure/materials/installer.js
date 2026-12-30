import config_default from "../../app/config.js";
import { base, current, installed, invalidate, labels, legacy, missing, parseManifest, root, same, verifyBytes } from "./index.js";
import fs, { existsSync, renameSync } from "node:fs";
import { join } from "node:path";
import { lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";

// src/infrastructure/materials/installer.ts
const repo = "https://github.com/V2233/alemonjs-cheese.git";
const pending = /* @__PURE__ */ new Map();
const busy = (key) => pending.has(key);
const bundle = (key) => join(root, "bundles", key);
async function localFile(path, limit) {
	const meta = await lstat(path);
	if (!meta.isFile() || meta.size > limit) throw Error("素材文件异常");
	return readFile(path);
}
async function check(key) {
	const active = existsSync(installed(key));
	const pack = active ? parseManifest(key, (await localFile(join(installed(key), "materials.json"), 16e4)).toString()) : base[key];
	const dir = active ? join(installed(key), "files") : legacy(key);
	const names = Object.keys(pack.files).filter((name) => active || key === "meme" && Number(name.split(".")[0]) < 24 || existsSync(join(dir, name)));
	if (!names.length) return labels[key] + "未选装";
	let bad = 0;
	for (const name of names) {
		const id = labels[key] + "/" + name;
		try {
			verifyBytes(key, name, await localFile(join(dir, name), pack.files[name].size), pack);
			missing.delete(id);
		} catch {
			bad++;
			missing.add(id);
		}
	}
	if (bad) throw Error("缺失或损坏 " + bad + " 张");
	return labels[key] + "校验通过，共 " + names.length + " 张";
}
async function source(key, url, tmp) {
	if (!url) return (name, limit) => localFile(join(bundle(key), name), limit);
	const git = await import("isomorphic-git");
	const { default: http } = await import("isomorphic-git/http/node");
	const options = {
		dir: join(tmp, "repo"),
		fs,
		cache: {}
	};
	const signal = AbortSignal.timeout(12e4);
	await git.clone({
		...options,
		http: { request: (req) => http.request({
			...req,
			signal
		}) },
		url,
		ref: "materials-" + key,
		depth: 1,
		singleBranch: true,
		noTags: true,
		noCheckout: true
	});
	const oid = await git.resolveRef({
		...options,
		ref: "HEAD"
	});
	if ((await git.listFiles({
		...options,
		ref: "HEAD"
	})).length !== Object.keys(base[key].files).length + 1) throw Error("分支文件数量不符");
	return async (filepath, limit) => {
		const result = await git.readBlob({
			...options,
			oid,
			filepath
		});
		if (result.blob.length > limit) throw Error("文件超过限制");
		return Buffer.from(result.blob);
	};
}
async function trust(key, m, url, old) {
	if (m.version < (old?.version ?? 1)) throw Error("禁止降级");
	if (old && old.version === m.version && !same(old, m)) throw Error("同版本内容变化");
	if (m.version === 1 || url === repo || old && same(old, m)) return;
	const response = await fetch("https://raw.githubusercontent.com/V2233/alemonjs-cheese/materials-" + key + "/materials.json", {
		signal: AbortSignal.timeout(8e3),
		redirect: "error"
	});
	if (!response.ok || !same(m, parseManifest(key, await response.text()))) throw Error("无法验证镜像版本");
}
async function managed(key, path) {
	if (!(await lstat(path)).isDirectory() || await readFile(join(path, ".cheese"), "utf8") !== key) throw Error("非受管目录");
	if ((await readdir(path)).some((n) => ![
		".cheese",
		"materials.json",
		"files"
	].includes(n))) throw Error("目录含额外文件");
	for (const n of [".cheese", "materials.json"]) {
		const item = join(path, n);
		if (existsSync(item) && !(await lstat(item)).isFile()) throw Error("素材目录含额外文件");
	}
	const folder = join(path, "files");
	if (existsSync(folder)) {
		if (!(await lstat(folder)).isDirectory()) throw Error("目录异常");
		for (const file of await readdir(folder, { withFileTypes: true })) if (!file.isFile() || !Object.hasOwn(base[key].files, file.name)) throw Error("素材目录含额外文件");
	}
}
async function canUninstall(key) {
	try {
		await managed(key, installed(key));
		return true;
	} catch {
		return false;
	}
}
async function run(key, action) {
	const label = labels[key];
	const dest = installed(key);
	const old = current(key, true);
	if (action === "检查") return check(key);
	if (action === "安装" && old) return label + "已安装，可检查或更新";
	if (action === "更新" && !existsSync(dest)) return label + "未安装，跳过更新";
	if (action === "更新" && old) try {
		const response = await fetch("https://raw.githubusercontent.com/V2233/alemonjs-cheese/materials-" + key + "/materials.json", {
			signal: AbortSignal.timeout(6e3),
			redirect: "error"
		});
		if (response.ok && same(old, parseManifest(key, await response.text()))) return label + "已是 v" + old.version;
	} catch {}
	if (action === "修复") try {
		return await check(key);
	} catch {}
	if (existsSync(dest)) await managed(key, dest);
	if (action === "卸载") {
		if (!existsSync(dest)) return label + "无可卸载的受管包";
		const trash = await mkdtemp(join(root, ".remove-"));
		renameSync(dest, join(trash, "pack"));
		invalidate(key);
		await rm(trash, {
			recursive: true,
			force: true
		});
		return label + "已卸载，保留内置及旧版素材";
	}
	await mkdir(root, { recursive: true });
	const backup = dest + ".previous";
	if (existsSync(backup)) {
		if (!existsSync(dest)) throw Error("素材备份恢复失败");
		await managed(key, backup);
		await rm(backup, { recursive: true });
	}
	const mirrors = config_default.getConfig("materials")?.mirrors;
	const urls = (Array.isArray(mirrors) ? mirrors : []).filter((v) => typeof v === "string" && v.startsWith("https://")).map((v) => v.replace("{url}", repo));
	urls.push(repo);
	if (existsSync(bundle(key))) {
		if (action === "更新") urls.push("");
		else urls.unshift("");
	}
	const errors = [];
	for (const url of new Set(urls)) {
		const tmp = await mkdtemp(join(root, ".install-"));
		try {
			const read = await source(key, url, tmp);
			const manifest = await read("materials.json", 16e4);
			const pack = parseManifest(key, manifest.toString());
			await trust(key, pack, url, old);
			if (old && same(old, pack) && action === "更新") return label + "已是 v" + old.version;
			const ready = join(tmp, "ready");
			await mkdir(join(ready, "files"), { recursive: true });
			for (const [name, entry] of Object.entries(pack.files)) {
				const path = "files/" + name;
				const data = await read(path, entry.size);
				verifyBytes(key, name, data, pack);
				await writeFile(join(ready, path), data);
			}
			await writeFile(join(ready, "materials.json"), manifest);
			await writeFile(join(ready, ".cheese"), key);
			if (existsSync(dest)) renameSync(dest, backup);
			try {
				renameSync(ready, dest);
			} catch (error) {
				if (existsSync(backup)) renameSync(backup, dest);
				throw error;
			}
			invalidate(key);
			if (existsSync(backup)) await rm(backup, { recursive: true }).catch(() => {});
			return label + action + "成功 v" + pack.version + " · " + Object.keys(pack.files).length + " 张";
		} catch (error) {
			const reason = error instanceof Error ? error.message : "";
			errors.push((url ? url === repo ? "GitHub" : "镜像" : "离线包") + " " + (/^[\u4e00-\u9fa5]/.test(reason) ? reason.slice(0, 45) : "下载或读取失败"));
		} finally {
			await rm(tmp, {
				recursive: true,
				force: true
			});
		}
	}
	throw Error(errors.join("，"));
}
function manage(key, action) {
	if (busy(key)) return Promise.resolve(labels[key] + "正在处理，请稍后查询");
	const task = run(key, action).finally(() => pending.delete(key));
	pending.set(key, task);
	return task;
}

export { busy, canUninstall, manage };