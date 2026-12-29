import config_default from "../../app/config.js";
import { Template } from "./common.js";
import { Mascot } from "./Mascot.js";
import { BannerArt } from "./BannerArt.js";
import _lvy_styles_c4bddb7ace3df3ccf3d8b94a_default from "../../_virtual/_lvy-styles_c4bddb7ace3df3ccf3d8b94a.js";
import React from "react";

// src/shared/components/CardPage.tsx
const themes = {
	menu: [
		"#ac580c",
		"#ffc444",
		"#fff2cf",
		"#ffdaa0",
		"奶酪小铺"
	],
	sky: [
		"#3565c4",
		"#91b9ff",
		"#e4f1ff",
		"#c9daff",
		"星愿手记"
	],
	quiz: [
		"#be4821",
		"#ffad87",
		"#fff0dd",
		"#ffd5b7",
		"梗图放映室"
	],
	rank: [
		"#9b5a0b",
		"#ffd370",
		"#fff2cf",
		"#ffdea0",
		"荣誉榜"
	],
	love: [
		"#be4168",
		"#ff97bb",
		"#ffebf0",
		"#ffd0e3",
		"心动手记"
	],
	mint: [
		"#08776b",
		"#5ae1c1",
		"#dbf8ef",
		"#b2efdf",
		"素材仓库"
	],
	tools: [
		"#366399",
		"#99c4ff",
		"#e5f1fe",
		"#cadffa",
		"奶酪工具箱"
	]
};
function CardPage({ scene, title, meta, children, footer, width, logo, banner, styles = [], globalStyle }) {
	const cfg = config_default.getConfig("theme");
	const dark = cfg.model === "dark";
	const [ink, highlight, soft, fade, category] = themes[scene];
	const custom = cfg.model === "custom";
	const variables = {
		"--accent": dark ? highlight : ink,
		"--tint": dark ? "color-mix(in srgb, var(--accent) 14%, #182438)" : soft,
		"--fade": dark ? "color-mix(in srgb, var(--accent) 22%, #121c30)" : fade,
		"--angle": cfg.mask_degree + "deg",
		"--mask": "#" + cfg.mask_color,
		"--alpha": cfg.mask_opacity
	};
	return /* @__PURE__ */ React.createElement(Template, {
		styleSheet: [...styles, _lvy_styles_c4bddb7ace3df3ccf3d8b94a_default],
		globalStyle,
		bodyStyle: width ? { width } : void 0,
		hideBackground: true
	}, /* @__PURE__ */ React.createElement("main", {
		className: "cc " + scene + (dark ? " night" : "") + (custom ? " custom" : ""),
		style: variables
	}, custom && cfg.bgurl && cfg.bgurl !== "https://acg.yaohud.cn/dm/AI.php" && /* @__PURE__ */ React.createElement("img", {
		className: "cc-bg",
		src: cfg.bgurl
	}), cfg.header_visible && banner && /* @__PURE__ */ React.createElement("header", { className: "cc-banner" }, /* @__PURE__ */ React.createElement(BannerArt, { name: scene === "sky" ? "运势" : scene === "love" ? "群友" : "识梗" }), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("b", null, "CHEESE · ", category), /* @__PURE__ */ React.createElement("h1", null, title), meta && /* @__PURE__ */ React.createElement("div", null, meta))), cfg.header_visible && !banner && /* @__PURE__ */ React.createElement("header", { className: "cc-cover" }, /* @__PURE__ */ React.createElement("div", { className: "cc-brand" }, /* @__PURE__ */ React.createElement("i", null), "CHEESE ", /* @__PURE__ */ React.createElement("span", null, " / "), category), /* @__PURE__ */ React.createElement("h1", null, title), meta && /* @__PURE__ */ React.createElement("div", { className: "cc-meta" }, meta), logo ? /* @__PURE__ */ React.createElement("img", {
		src: logo,
		className: "cc-hero cc-logo"
	}) : /* @__PURE__ */ React.createElement(Mascot, { scene })), !cfg.header_visible && meta && /* @__PURE__ */ React.createElement("div", { className: "cc-meta cc-compact" }, meta), children, /* @__PURE__ */ React.createElement("footer", { className: "cc-footer" }, /* @__PURE__ */ React.createElement("span", null, footer || "愿你今天也有好心情"), /* @__PURE__ */ React.createElement("b", null, "CHEESE ✦"))));
}
function Section({ title, extra, children }) {
	return /* @__PURE__ */ React.createElement("section", { className: "cc-section" }, /* @__PURE__ */ React.createElement("div", { className: "cc-heading" }, /* @__PURE__ */ React.createElement("h2", null, title), /* @__PURE__ */ React.createElement("small", null, extra)), children);
}
function Avatar({ src, name, size = 44 }) {
	return /* @__PURE__ */ React.createElement("span", {
		className: "cc-avatar",
		style: {
			width: size,
			height: size,
			fontSize: size * .42
		}
	}, src ? /* @__PURE__ */ React.createElement("img", {
		alt: Array.from(name)[0] || "酪",
		src
	}) : Array.from(name)[0] || "酪");
}
function Metrics({ items }) {
	return /* @__PURE__ */ React.createElement("div", { className: "cc-metrics" }, items.map(([label, val]) => /* @__PURE__ */ React.createElement("div", { key: label }, /* @__PURE__ */ React.createElement("small", null, label), /* @__PURE__ */ React.createElement("b", null, val))));
}
function Bar({ value, max }) {
	return /* @__PURE__ */ React.createElement("div", { className: "cc-bar" }, /* @__PURE__ */ React.createElement("div", { style: { width: Math.min(100, Math.max(0, 100 * value / Math.max(1, max))) + "%" } }));
}

export { Avatar, Bar, CardPage, Metrics, Section };