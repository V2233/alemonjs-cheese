import { writeAtomic } from "../../infrastructure/storage/files.js";
import QRCode from "qrcode";

// src/shared/utils/qrcode.ts
async function getQRCode(data, outputPath = "", options) {
	const url = await QRCode.toDataURL(data, {
		type: "image/png",
		...options
	});
	if (outputPath) await writeAtomic(outputPath, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
	return url;
}

export { getQRCode };