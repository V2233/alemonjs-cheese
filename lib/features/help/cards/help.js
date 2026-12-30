import { Hub } from "./Hub.js";
import { MaterialHelp } from "../../materials/cards/help.js";
import { CardPage, Section } from "../../../shared/components/CardPage.js";
import { pluginInfo } from "../../../package.js";
import { join } from "node:path";
import React from "react";

// src/features/help/cards/help.tsx
function Help({ data: d }) {
	const scene = {
		运势: "sky",
		识梗: "quiz",
		群友: "love",
		工具: "tools"
	}[d.category];
	const dedicated = d.materials && !d.list.length;
	const builtin = d.logo_img === join(pluginInfo.PUBLIC_PATH, "cheese.png");
	return /* @__PURE__ */ React.createElement(CardPage, {
		banner: !!scene && scene !== "tools",
		scene: dedicated ? "mint" : scene || "menu",
		title: d.category && scene ? d.category + "帮助" : d.title,
		meta: d.overview ? "点击下方分类，查看完整指令" : dedicated ? "查看素材状态，按需管理素材包" : builtin ? "发送指令或点击下方按钮" : d.desc,
		logo: builtin ? void 0 : d.logo_img,
		width: d.width,
		footer: d.logo || (d.overview ? "群里试试 /今日运势 或 /看图识梗" : d.category ? "发送 /奶酪帮助 返回功能导航" : "发送指令或点击下方按钮")
	}, d.overview ? /* @__PURE__ */ React.createElement(Hub, { avatars: !!d.avatars }) : d.list.map((group, i) => /* @__PURE__ */ React.createElement(Section, {
		title: group.title,
		extra: group.desc || String(group.list.length).padStart(2, "0") + " 项",
		key: i
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-grid" }, group.list.map((p, j) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-tile",
		key: j,
		style: { gridColumn: group.list.length % 2 && j === group.list.length - 1 ? "1/-1" : void 0 }
	}, /* @__PURE__ */ React.createElement("b", { style: { fontSize: p.label?.length > 10 ? 15 : 17 } }, p.label?.startsWith("/") ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: "cc-accent" }, "/"), p.label.slice(1)) : p.label), /* @__PURE__ */ React.createElement("small", null, p.desc)))))), d.tools && /* @__PURE__ */ React.createElement("div", {
		className: "cc-tile cc-row",
		style: { marginTop: 12 }
	}, /* @__PURE__ */ React.createElement("b", null, "素材管理"), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, "/奶酪帮助 素材")), d.materials && /* @__PURE__ */ React.createElement(MaterialHelp, null));
}

export { Help as default };