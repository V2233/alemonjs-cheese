import { storage, writeAtomic } from "../storage/files.js";
import config_default from "../../app/config.js";
import { extname } from "node:path";
import Vips from "wasm-vips";
import textToSvg from "text-to-svg";

// src/infrastructure/render/imageProcessor.ts
async function processFolder(inputFolder, outputFolder) {
	const { store } = storage();
	for (const file of await store.readdir(inputFolder)) {
		const input = inputFolder + "/" + file;
		const output = outputFolder + "/" + file;
		if ((await store.stat(input)).isDirectory()) await processFolder(input, output);
		else if (isImageFile(input)) await compressImage(input, output);
	}
}
function isImageFile(path) {
	return [
		".jpg",
		".jpeg",
		".png",
		".gif",
		".bmp",
		".webp"
	].includes(extname(path).toLowerCase());
}
async function compressImage(input, output, targetSize = 0) {
	const result = await compressImageFromBuffer(await storage().store.readFile(input), targetSize);
	await writeAtomic(output, result);
	return result;
}
let runtime;
async function transform(bytes, apply) {
	runtime ??= Vips({ dynamicLibraries: ["vips-resvg.wasm"] }).then((vips) => {
		vips.concurrency(2);
		return vips;
	});
	const vips = await runtime;
	const images = [];
	const track = (image) => {
		images.push(image);
		return image;
	};
	try {
		const image = track(vips.Image.newFromBuffer(bytes));
		const format = image.getString("vips-loader").split("load")[0];
		const ext = [
			"jpeg",
			"webp",
			"gif"
		].includes(format) ? "." + format : ".png";
		return Buffer.from(apply(image, track, ext, vips));
	} finally {
		for (const image of images.reverse()) image.delete();
	}
}
async function compressImageFromBuffer(buffer, targetSize = 0) {
	const theme = config_default.getConfig("theme");
	targetSize ||= theme?.compress || 0;
	if (!targetSize) return buffer;
	const scale = Math.sqrt(targetSize * 1024 / buffer.length);
	return transform(buffer, (image, track, ext) => {
		const output = track(image.resize(scale));
		return theme.quality == 100 ? output.writeToBuffer(ext, { keep: "none" }) : output.writeToBuffer(".jpg", {
			keep: "none",
			Q: Number(theme.quality)
		});
	});
}
function streamToBuffer(stream) {
	return new Promise((resolve, reject) => {
		const bufferList = [];
		stream.on("data", (data) => {
			bufferList.push(data);
		});
		stream.on("error", (err) => {
			reject(err);
		});
		stream.on("end", () => {
			resolve(Buffer.concat(bufferList));
		});
	});
}
async function bufferOf(value) {
	return typeof value === "string" ? storage().store.readFile(value) : value;
}
async function dealWithStream(basePicture) {
	const data = await transform(await bufferOf(basePicture), (image, track) => track(image.thumbnailImage(100, {
		height: 100,
		crop: "entropy"
	})).writeToBuffer(".png", { keep: "none" }));
	await writeAtomic("img/water.png", data);
}
async function dealWithBuffer(basePicture) {
	const data = await transform(await bufferOf(basePicture), (image, track) => track(image.resize(800 / image.width)).writeToBuffer(".webp", { keep: "none" }));
	await writeAtomic("img/3.webp", data);
}
async function composite(base, overlay, left, top, watermark) {
	return transform(base, (image, track, ext, vips) => {
		const layer = track(vips.Image.newFromBuffer(overlay));
		const output = track(image.composite2(layer, watermark ? "overlay" : "over", {
			x: left,
			y: top
		}));
		return watermark ? output.writeToBuffer(".webp", { Q: 90 }) : output.writeToBuffer(ext);
	});
}
async function addText(basePicture, font, newFilePath) {
	const { fontSize, text, color, left, top } = font;
	const input = Buffer.from(textToSvg.loadSync().getSVG(text, {
		fontSize,
		anchor: "left top",
		attributes: { fill: color }
	}));
	await writeAtomic(newFilePath, await composite(await bufferOf(basePicture), input, left, top, false));
}
async function addWatermark(basePicture, watermarkPicture, newFilePath) {
	await writeAtomic(newFilePath, await composite(await bufferOf(basePicture), await bufferOf(watermarkPicture), 50, 50, true));
}

export { addText, addWatermark, compressImage, compressImageFromBuffer, dealWithBuffer, dealWithStream, isImageFile, processFolder, streamToBuffer };