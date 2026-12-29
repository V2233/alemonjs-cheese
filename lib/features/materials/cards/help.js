import { Section } from "../../../shared/components/CardPage.js";
import { materialConfirm, materialHelp, materialUsage } from "../help.js";
import React from "react";

// src/features/materials/cards/help.tsx
function MaterialHelp() {
	return /* @__PURE__ */ React.createElement(Section, {
		title: "素材管理",
		extra: "仅机器人主人"
	}, materialHelp.map(({ title, rows }, index) => /* @__PURE__ */ React.createElement("div", {
		key: title,
		className: "cc-panel cc-list",
		style: { marginTop: 10 }
	}, /* @__PURE__ */ React.createElement("b", { className: "cc-accent" }, title), rows.map(([command, desc, args]) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-row cc-line",
		style: { paddingBlock: 7 },
		key: command
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", null, "/", command), args && /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 13,
		color: "var(--accent)"
	} }, args)), /* @__PURE__ */ React.createElement("small", { style: {
		maxWidth: "46%",
		textAlign: "right"
	} }, desc))), index > 0 && /* @__PURE__ */ React.createElement("div", {
		className: "cc-note",
		style: {
			fontSize: 14,
			margin: "2px 0 9px",
			padding: "7px 10px"
		}
	}, index === 1 ? "示例「/奶酪安装素材 识梗」。安装和卸载须选一项，更新、检查、修复默认全部。" : "卸载和清缓存需在 60 秒内确认。确认码由机器人提供。"))));
}

export { MaterialHelp };