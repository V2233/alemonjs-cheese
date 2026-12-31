import { templates } from "./templates.js";
import { initialText, storage, writeAtomic } from "../infrastructure/storage/files.js";
import YamlHandler from "./yamlHandler.js";
import chokidar from "chokidar";
import _ from "lodash";
import { join } from "node:path";
import YAML from "yaml";

// src/app/config.ts
/**
* ********
* 配置文件
* ********
*/
var Cfg = class {
	get userConfigDir() {
		return join(storage().root, "config");
	}
	/**
	*
	*/
	config = {};
	/**
	* 监听文件
	*/
	watcher = {};
	pending = Promise.resolve();
	starting;
	closing = false;
	async dispose() {
		this.closing = true;
		await this.starting?.catch(() => {});
		await Promise.all(Object.values(this.watcher).map((w) => w.close()));
		await this.pending;
		this.watcher = {};
		this.config = {};
		this.starting = void 0;
	}
	start() {
		if (this.closing && this.starting) return Promise.reject(Error("配置正在关闭"));
		this.closing = false;
		return this.starting ??= this.mergeYamlFile().catch((error) => {
			this.starting = void 0;
			throw error;
		});
	}
	enqueue(job) {
		const task = this.pending.then(job);
		this.pending = task.catch(() => {});
		return task;
	}
	/**
	* 设置描述
	*/
	get description() {
		const cfgMap = {
			materials: this.getConfig("materials"),
			theme: this.getConfig("theme"),
			ai: this.getConfig("ai"),
			meme: this.getConfig("meme"),
			composite_img: this.getConfig("composite_img"),
			help: this.getConfig("help"),
			mermaid: this.getConfig("mermaid")
		};
		return [
			{
				key: "theme",
				title: "主题设置",
				value: [
					{
						prop: "bgurl",
						title: "背景图片",
						desc: "网络地址或本地绝对路径",
						value: cfgMap["theme"]["bgurl"],
						component: "text"
					},
					{
						prop: "mask_color",
						title: "蒙版颜色",
						desc: "仅支持十六进制颜色，不要带#号",
						value: cfgMap["theme"]["mask_color"],
						component: "text"
					},
					{
						prop: "mask_degree",
						title: "蒙版渐变角度",
						desc: "蒙版颜色渐变角度(0-360)",
						value: cfgMap["theme"]["mask_degree"],
						component: "number"
					},
					{
						prop: "mask_opacity",
						title: "蒙版透明度",
						desc: "优先级高于十六进制色透明度",
						value: cfgMap["theme"]["mask_opacity"],
						component: "text"
					},
					{
						prop: "model",
						title: "主题模式",
						desc: "light|dark|custom,仅custom时前三个设置有效",
						value: cfgMap["theme"]["model"],
						component: "select",
						children: [
							"light",
							"dark",
							"custom"
						]
					},
					{
						prop: "header_visible",
						title: "标题栏可见",
						desc: "后加true或false如 奶酪设置标题栏可见false",
						value: cfgMap["theme"]["header_visible"],
						component: "switch"
					},
					{
						prop: "width",
						title: "图片宽度",
						desc: "范围480px-768px，非必要请勿更改",
						value: cfgMap["theme"]["width"],
						component: "text"
					},
					{
						prop: "ratio",
						title: "图片缩放",
						desc: "css的scale属性，改变渲染分辨率，适合提高清晰度",
						value: cfgMap["theme"]["ratio"],
						component: "number"
					},
					{
						prop: "compress",
						title: "图片压缩",
						desc: "单位kB,改变生成分辨率，为0表示不压缩，可节省网络开销",
						value: cfgMap["theme"]["compress"],
						component: "number"
					},
					{
						prop: "quality",
						title: "图片质量",
						desc: "数值(0-100)，不改变生成分辨率，低于100会转jpeg有损压缩",
						value: cfgMap["theme"]["quality"],
						component: "number"
					},
					{
						prop: "luck_animation",
						title: "改命动画开启",
						desc: "改命时播放已安装的运势动画",
						value: cfgMap.theme.luck_animation ?? true,
						component: "switch"
					},
					{
						prop: "luck_animation_seconds",
						title: "改命动画等待时间",
						desc: "动画到结果的等待秒数（0 至 60）",
						value: cfgMap.theme.luck_animation_seconds ?? 3,
						component: "number"
					},
					{
						prop: "favor_milestones",
						title: "亲密里程碑生图",
						desc: "首次互动及达到亲密值里程碑时发送纪念卡",
						value: cfgMap.theme.favor_milestones ?? true,
						component: "switch"
					}
				]
			},
			{
				key: "ai",
				title: "AI设置",
				value: [
					{
						prop: "is_open",
						title: "ai开启",
						desc: "后面加true或false如 奶酪设置ai开启true",
						value: cfgMap["ai"]["is_open"],
						component: "switch"
					},
					{
						prop: "prefix",
						title: "ai前缀",
						desc: "默认为空，被@就会回复，可设置前缀触发",
						value: cfgMap["ai"]["prefix"],
						component: "text"
					},
					{
						prop: "ctx_num",
						title: "ai对话上限",
						desc: "让ai知道群消息的前多少次对话",
						value: cfgMap["ai"]["ctx_num"],
						component: "number"
					},
					{
						prop: "model",
						title: "ai模型",
						desc: "详情查看chatgpt官网",
						value: cfgMap["ai"]["model"],
						component: "text"
					},
					{
						prop: "api_key",
						title: "openaikey",
						desc: "留空保留已保存的密钥，填写新值可替换",
						value: "",
						component: "text"
					}
				]
			},
			{
				key: "meme",
				title: "看图识梗",
				value: [
					{
						prop: "timeout",
						title: "发起超时",
						desc: "多少秒后自动结束上下文",
						value: cfgMap["meme"]["timeout"],
						component: "number"
					},
					{
						prop: "interval",
						title: "识梗间隔",
						desc: "每两题间隔多少秒",
						value: cfgMap["meme"]["interval"],
						component: "number"
					},
					{
						prop: "merge_img",
						title: "识梗合并渲染开启",
						desc: "后面加true或false，图文合成单图",
						value: cfgMap["meme"]["merge_img"],
						component: "switch"
					},
					{
						prop: "merge_result",
						title: "识梗结算生图",
						desc: "答题后生成答案卡片",
						value: cfgMap.meme.merge_result,
						component: "switch"
					}
				]
			},
			{
				key: "mermaid",
				title: "流程图",
				value: [{
					prop: "use_theme",
					title: "流程图背景开启",
					desc: "是否使用主题背景，跟true或false",
					value: cfgMap["mermaid"]["use_theme"],
					component: "switch"
				}]
			}
		];
	}
	/**
	* 得到默认配置
	* @param name 配置文件名称
	* @returns
	*/
	getdefSet(name) {
		return this.getYaml("default_config", name);
	}
	/**
	* 得到生成式配置
	* @param name
	* @returns
	*/
	getConfig(name) {
		return this.getYaml("config", name);
	}
	/**
	* 得到合并配置
	* @param name
	* @returns
	*/
	getMergedConfig(name) {
		const config = this.getYaml("config", name);
		return {
			...this.getYaml("default_config", name),
			...config
		};
	}
	/**
	* 快速修改配置
	* @param data 要设置的数据
	* @param parentKeys 键的路径，数组格式分隔
	* @param name 文件名
	* @returns
	*/
	setConfig(data, parentKeys, name) {
		return this.edit(name, (doc) => doc.setDataRecursion(data, parentKeys));
	}
	setYamlAll(name, data) {
		return this.edit(name, (doc) => {
			for (const [key, value] of Object.entries(data)) doc.set(key, value);
		});
	}
	getYaml(type, name) {
		const key = type + "." + name;
		if (this.config[key]) return this.config[key];
		return this.config["default_config." + name] ??= YAML.parse(templates[name]);
	}
	edit(name, change) {
		if (this.closing) return Promise.reject(Error("配置已关闭"));
		return this.enqueue(async () => {
			const path = "config/" + name + ".yaml";
			const text = await storage().store.readFile(path, "utf8");
			const { doc } = this.parseConfig(name, text);
			change(doc);
			const output = doc.document.toString();
			const value = new YamlHandler(output).jsonData;
			await writeAtomic(path, output, { expected: text });
			this.config["config." + name] = value;
		});
	}
	parseConfig(name, text, startup = false) {
		const doc = new YamlHandler(text);
		const cfg = doc.jsonData;
		if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) throw Error("无效配置 " + name);
		const defaults = YAML.parse(templates[name]);
		for (const [key, value] of Object.entries(defaults)) if (name === "meme" && key === "merge_result" && !(key in cfg) && "merge_img" in cfg) doc.set(key, cfg.merge_img);
		else if (!(key in cfg) || startup && key === "default") {
			if (!_.isEqual(value, cfg[key])) doc.set(key, value);
		} else if (key !== "default" && _.isPlainObject(value)) {
			const merged = _.merge({}, value, cfg[key]);
			if (!_.isEqual(merged, cfg[key])) doc.set(key, merged);
		}
		return {
			doc,
			changed: !_.isEqual(cfg, doc.jsonData)
		};
	}
	async mergeYamlFile() {
		for (const [name, defaults] of Object.entries(templates)) {
			const path = "config/" + name + ".yaml";
			const { text, fresh } = await initialText(path, defaults);
			const key = "config." + name;
			let parsed;
			try {
				parsed = this.parseConfig(name, text, true);
			} catch {
				console.warn("[奶酪] " + path + " 配置解析失败，保留原件，本次使用默认值");
				this.config[key] = YAML.parse(defaults);
				this.watch(key, path);
				continue;
			}
			const { doc, changed } = parsed;
			if (fresh || changed) await writeAtomic(path, changed ? doc.document.toString() : text, { expected: fresh ? null : text });
			this.config[key] = doc.jsonData;
			this.watch(key, path);
		}
	}
	watch(key, path) {
		if (this.watcher[key]) return;
		const watcher = chokidar.watch(join(storage().root, path), { ignoreInitial: true });
		const reload = () => !this.closing && this.enqueue(async () => {
			try {
				const text = await storage().store.readFile(path, "utf8");
				this.config[key] = this.parseConfig(key.slice(7), text).doc.jsonData;
			} catch {
				console.warn("[奶酪] " + path + " 配置解析失败，保留上次有效配置");
			}
		});
		watcher.on("change", reload).on("add", reload);
		this.watcher[key] = watcher;
	}
};
var config_default = new Cfg();

export { config_default as default };