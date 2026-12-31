import { storage } from "../../infrastructure/storage/files.js";
import { createHash } from "node:crypto";
import fetch from "node-fetch";
import { URL } from "url";

// src/shared/utils/index.ts
/**
* 格式化时间
* @param timeStamp 时间戳
* @param format 'YYYY/MM/DD hh:mm:ss'
* @returns 'YYYY/MM/DD hh:mm:ss'
*/
function getTime(timeStamp = /* @__PURE__ */ new Date(), format = "YYYY/MM/DD hh:mm:ss") {
	const padZero = (num) => num.toString().padStart(2, "0");
	const options = {
		YYYY: () => timeStamp.getFullYear().toString(),
		MM: () => padZero(timeStamp.getMonth() + 1),
		DD: () => padZero(timeStamp.getDate()),
		hh: () => padZero(timeStamp.getHours() % 12 || 12),
		HH: () => padZero(timeStamp.getHours()),
		mm: () => padZero(timeStamp.getMinutes()),
		ss: () => padZero(timeStamp.getSeconds()),
		a: () => timeStamp.getHours() < 12 ? "am" : "pm",
		A: () => timeStamp.getHours() < 12 ? "AM" : "PM"
	};
	let formattedDate = format;
	for (const key in options) if (format.includes(key)) formattedDate = formattedDate.replace(new RegExp(key, "g"), options[key]());
	return formattedDate;
}
/**
* 获取文件buffer
* @param url
* @returns
*/
async function requestBuffer(url) {
	if (!/^https?:/i.test(url)) return storage().store.readFile(url);
	const response = await fetch(new URL(url));
	if (!response.ok) throw Error("HTTP " + response.status);
	return Buffer.from(await response.arrayBuffer());
}
/**
* 休眠
* @param ms
* @returns
*/
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
* 十六进制转RGB
* @param hex
* @param opacity
* @returns
*/
function hexToRgb(hex, opacity = .5) {
	hex = hex.replace(/^#/, "");
	if (hex.length === 3) hex = hex.split("").map((x) => x + x).join("");
	const color = hex.match(/.{2}/g)?.map((x) => parseInt(x, 16)) || [];
	if (color.length == 3) return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${opacity})`;
	if (color.length == 4) return `rgba(${color[1]}, ${color[2]}, ${color[2]}, ${(color[0] / 255).toFixed(2)})`;
	return "#" + hex;
}
/**
* 获取md5
* @param buffer
* @returns
*/
async function createMD5(buffer) {
	const hash = createHash("md5");
	hash.update(buffer);
	return hash.digest("hex");
}

export { createMD5, getTime, hexToRgb, requestBuffer, sleep };