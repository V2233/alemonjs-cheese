import { BannerArt } from "../../../shared/components/BannerArt.js";
import { Bar, CardPage, Metrics, Section } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/materials/cards/status.tsx
function MaterialCard({ data }) {
	const installed = data.packs.reduce((n, p) => n + p.count, 0);
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "mint",
		title: "奶酪素材",
		meta: "资源管理 · 机器人主人",
		footer: "清理缓存会保留已安装的素材"
	}, !!data.results?.length && /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel",
		style: { marginBottom: 14 }
	}, /* @__PURE__ */ React.createElement("b", { className: "cc-accent" }, "操作结果"), data.results.map((line, index) => /* @__PURE__ */ React.createElement("div", {
		key: index,
		style: {
			marginTop: 8,
			overflowWrap: "anywhere"
		}
	}, line))), /* @__PURE__ */ React.createElement(Metrics, { items: [
		["已有素材", installed + " 张"],
		["动态缓存", data.cache + " MiB"],
		["缺失记录", data.missing + " 条"]
	] }), /* @__PURE__ */ React.createElement(Section, {
		title: "素材包",
		extra: data.packs.length + " 个"
	}, data.packs.map((p) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel",
		key: p.title,
		style: { marginBottom: 12 }
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-row" }, /* @__PURE__ */ React.createElement("div", {
		className: "cc-pack",
		style: { background: p.title === "识梗" ? "#d26832" : "#516abb" }
	}, /* @__PURE__ */ React.createElement(BannerArt, { name: p.title })), /* @__PURE__ */ React.createElement("b", {
		className: "cc-text",
		style: { fontSize: 20 }
	}, p.title === "识梗" ? "看图识梗" : "运势动画"), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, p.source)), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: { marginTop: 16 }
	}, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", { className: "cc-score" }, p.count), " ", /* @__PURE__ */ React.createElement("small", null, "/ ", p.total, " 张")), /* @__PURE__ */ React.createElement("small", null, "完整包 ", p.mb, " MiB")), /* @__PURE__ */ React.createElement(Bar, {
		value: p.count,
		max: p.total
	}), /* @__PURE__ */ React.createElement("p", { className: "cc-caption" }, p.title === "识梗" ? "题库覆盖四档难度，支持按钮抢答。" : "改命时播放幸运物动画，未安装时直接展示结果。")))));
}

export { MaterialCard as default };