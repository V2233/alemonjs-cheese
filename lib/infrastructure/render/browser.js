import { Component, Playwright } from "jsxp";

// src/infrastructure/render/browser.ts
let browser;
async function renderCard(component, options) {
	const html = await new Component().compile({ component }, "local");
	browser ??= new Playwright();
	return browser.render(html, options);
}
async function closeRenderer() {
	await browser?.close();
	browser = void 0;
}

export { closeRenderer, renderCard };