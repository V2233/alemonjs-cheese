import { pluginInfo } from "../../../package.js";
import { getTime } from "../../../shared/utils/index.js";
import { Avatar, CardPage, Section } from "../../../shared/components/CardPage.js";
import { join } from "node:path";
import React from "react";

// src/features/luck/cards/today_luck.tsx
function TodayLuck({ data: d }) {
	const charm = d.luckData.luckyCharm;
	const count = d.debris;
	const name = d.name || "今日签主";
	return /* @__PURE__ */ React.createElement(CardPage, {
		banner: true,
		scene: "sky",
		title: "今日运势",
		meta: getTime(/* @__PURE__ */ new Date(), "YYYY.MM.DD"),
		footer: "愿这一签，给今天添一点好运"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-scroll" }, /* @__PURE__ */ React.createElement("div", { className: "cc-row" }, /* @__PURE__ */ React.createElement(Avatar, {
		src: d.avator,
		name,
		size: 58
	}), /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", null, name), /* @__PURE__ */ React.createElement("div", {
		className: "cc-accent",
		style: {
			fontSize: 22,
			letterSpacing: 2
		}
	}, d.luckyStar)), /* @__PURE__ */ React.createElement("div", { className: "cc-seal" }, d.luckData.fortuneSummary)), /* @__PURE__ */ React.createElement("div", { className: "cc-note" }, d.signText), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: { margin: "15px 0 6px" }
	}, /* @__PURE__ */ React.createElement("b", null, "鸣神签"), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, d.fortuneSummary)), /* @__PURE__ */ React.createElement("p", { className: "cc-caption" }, d.unSignText)), /* @__PURE__ */ React.createElement(Section, {
		title: "御神签",
		extra: "星运 " + d.starCount + " / 7"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel" }, /* @__PURE__ */ React.createElement("p", null, d.luckData.signText), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: {
			borderTop: "1px solid var(--line)",
			marginTop: 15,
			paddingTop: 15
		}
	}, /* @__PURE__ */ React.createElement("img", {
		style: {
			width: 96,
			flexShrink: 0,
			height: 96,
			objectFit: "contain",
			background: "var(--tint)",
			borderRadius: 20
		},
		src: join(pluginInfo.PUBLIC_PATH, "apps/luck/luckySignName", charm + ".png")
	}), /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", { className: "cc-accent" }, "幸运物 · ", charm), /* @__PURE__ */ React.createElement("p", { className: "cc-caption" }, d.luckData.unSignText))))), /* @__PURE__ */ React.createElement(Section, {
		title: "命运碎片",
		extra: count != null && `持有 ${count} 个`
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel" }, count != null && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "cc-row" }, /* @__PURE__ */ React.createElement("b", null, count >= 7 ? "已集齐 7 个碎片" : `再收集 ${7 - count} 个就集齐了`), /* @__PURE__ */ React.createElement("span", { className: "cc-score" }, Math.min(count, 7), " / 7")), /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		gap: 6,
		margin: "10px 0 14px"
	} }, Array.from({ length: 7 }, (_, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			height: 14,
			clipPath: "polygon(12% 0,100% 0,88% 100%,0 100%)",
			flex: 1,
			borderRadius: 10,
			background: i < count ? "var(--accent)" : "var(--tint)"
		}
	})))), /* @__PURE__ */ React.createElement("p", {
		className: "cc-caption",
		style: { whiteSpace: "pre-line" }
	}, d.tip))));
}

export { TodayLuck as default };