import { CardPage, Section } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/setting/cards/setting.tsx
function Setting({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		title: "奶酪设置",
		scene: "tools",
		meta: "奶酪设置 + 设置项 + 值",
		footer: "仅机器人主人可修改设置"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-tile" }, /* @__PURE__ */ React.createElement("small", null, "指令示例"), /* @__PURE__ */ React.createElement("b", { className: "cc-accent" }, "奶酪设置主题模式dark")), data.map((group) => /* @__PURE__ */ React.createElement(Section, {
		key: group.key,
		title: group.title,
		extra: group.value.length + " 项"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-list" }, group.value.map((p) => {
		const value = p.prop === "api_key" ? "已隐藏" : String(p.value ?? "") || "未设置";
		const wide = value.length > 15;
		return /* @__PURE__ */ React.createElement("div", {
			key: p.prop,
			className: "cc-line" + (wide ? "" : " cc-row")
		}, /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", null, p.title), /* @__PURE__ */ React.createElement("div", { className: "cc-muted" }, p.desc)), typeof p.value === "boolean" ? /* @__PURE__ */ React.createElement("div", { className: "cc-row" }, /* @__PURE__ */ React.createElement("small", null, p.value ? "开启" : "关闭"), /* @__PURE__ */ React.createElement("div", { style: {
			width: 39,
			padding: 3,
			borderRadius: 20,
			background: p.value ? "var(--accent)" : "var(--muted)"
		} }, /* @__PURE__ */ React.createElement("div", { style: {
			height: 16,
			width: 16,
			borderRadius: 12,
			background: "var(--paper)",
			marginLeft: p.value ? "auto" : 0
		} }))) : /* @__PURE__ */ React.createElement("div", { className: wide ? "cc-note" : "cc-pill" }, value));
	})))));
}

export { Setting as default };