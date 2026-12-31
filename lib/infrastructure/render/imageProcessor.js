import { storage, writeAtomic } from "../storage/files.js";
import config_default from "../../app/config.js";
import { extname } from "node:path";
import sizeOf from "image-size";
import sharp from "sharp";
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
function compressImageFromBuffer(buffer, targetSize = 0) {
	const theme = config_default.getConfig("theme");
	if (!targetSize) targetSize = theme?.compress || 0;
	if (targetSize === 0) return Promise.resolve(buffer);
	const dimensions = sizeOf(buffer);
	const originalSize = buffer.length;
	const scaleFactor = Math.sqrt(targetSize * 1024 / originalSize);
	const size = dimensions.width && dimensions.height ? [Math.round(dimensions.width * scaleFactor), Math.round(dimensions.height * scaleFactor)] : [null, null];
	return new Promise((resolve, reject) => {
		if (theme.quality == 100) sharp(buffer).resize(...size).toBuffer().then((data) => {
			resolve(data);
		}).catch((err) => {
			if (err) reject(err);
		});
		else sharp(buffer).resize(...size).jpeg({ quality: theme.quality }).toBuffer().then((data) => {
			resolve(data);
		}).catch((err) => {
			if (err) reject(err);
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
	await writeAtomic("img/water.png", await sharp(await bufferOf(basePicture)).resize({
		width: 100,
		height: 100,
		fit: "cover",
		position: sharp.strategy.entropy
	}).toBuffer());
}
async function dealWithBuffer(basePicture) {
	await writeAtomic("img/3.webp", await sharp(await bufferOf(basePicture)).resize(800).webp().toBuffer());
}
async function addText(basePicture, font, newFilePath) {
	const { fontSize, text, color, left, top } = font;
	const input = Buffer.from(textToSvg.loadSync().getSVG(text, {
		fontSize,
		anchor: "left top",
		attributes: { fill: color }
	}));
	await writeAtomic(newFilePath, await sharp(await bufferOf(basePicture)).composite([{
		input,
		top,
		left
	}]).withMetadata().toBuffer());
}
async function addWatermark(basePicture, watermarkPicture, newFilePath) {
	const input = await bufferOf(watermarkPicture);
	await writeAtomic(newFilePath, await sharp(await bufferOf(basePicture)).composite([{
		input,
		blend: "overlay",
		left: 50,
		top: 50
	}]).withMetadata().webp({ quality: 90 }).toBuffer());
}

export { addText, addWatermark, compressImage, compressImageFromBuffer, dealWithBuffer, dealWithStream, isImageFile, processFolder, streamToBuffer };