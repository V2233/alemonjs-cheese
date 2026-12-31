import { Picture } from "jsxp";

// src/infrastructure/render/browser.ts
let picture;
async function renderCard(component, options) {
	picture ??= new Picture();
	const image = await picture.screenshot({ component }, options);
	if (!image?.length) throw new Error("卡片渲染失败");
	return image;
}
async function closeRenderer() {
	const current = picture;
	picture = void 0;
	await current?.dispose();
}

export { closeRenderer, renderCard };