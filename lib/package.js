import { author, description, name, version } from "./package2.js";
import { getConfig } from "alemonjs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

// src/package.ts
const WORK_PATH = process.cwd();
const botPackageObj = getConfig().package;
const _dirname = fileURLToPath(import.meta.url);
const ROOT_PATH = join(_dirname, "../../");
const DIST_PATH = join(_dirname, "../");
const PUBLIC_PATH = join(ROOT_PATH, "public");
const ROOT_NAME = basename(ROOT_PATH);
const DATA_PATH = join(WORK_PATH, ".data", "alemonjs-cheese");
/**
* @property { string } DIST_PATH 插件编译输出目录或src目录
* @property { string } DATA_PATH 插件data输出目录
* @property { string } ROOT_PATH 插件根路径
* @property { string } ROOT_NAME 插件包目录名用于路径拼接
* @property { string } PUBLIC_PATH 插件静态资源目录
* @property { string } PLUGIN_NAME 插件包名
* @property { string } PLUGIN_VERSION 插件版本
* @property { string } PLUGIN_DESC 插件描述
* @property { string } PLUGIN_AUTHOR 插件作者
*/
const pluginInfo = {
	DIST_PATH,
	DATA_PATH,
	ROOT_PATH,
	ROOT_NAME,
	PUBLIC_PATH,
	PLUGIN_NAME: name,
	PLUGIN_VERSION: version,
	PLUGIN_DESC: description,
	PLUGIN_AUTHOR: author
};
/**
* @property { string } WORK_PATH 机器人工作目录
* @property { string } BOT_NAME 机器人名称
* @property { string } BOT_VERSION 机器人版本
* @property { string } BOT_AUTHOR 机器人作者
* @property { string } BOT_DESC 机器人描述
*/
const botInfo = {
	WORK_PATH,
	BOT_NAME: botPackageObj?.name,
	BOT_VERSION: botPackageObj?.version,
	BOT_DESC: botPackageObj?.description,
	BOT_AUTHOR: botPackageObj?.author
};

export { botInfo, pluginInfo };