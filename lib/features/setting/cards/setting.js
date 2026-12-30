import { settingPages } from "../pages.js";
import { CardPage, Section } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/setting/cards/setting.tsx
function Setting({ data, page, changed }) {
	const pages = settingPages(data);
	const selected = pages.find((p) => p.name === page);
	const example = selected?.group.value.some((field) => field.prop === "luck_animation") ? "/奶酪设置改命动画等待时间3" : "/奶酪设置主题模式dark";
	return /* @__PURE__ */ React.createElement(CardPage, {
		title: selected ? "设置 · " + selected.name : "奶酪设置",
		scene: "tools",
		meta: selected ? "修改方式：/奶酪设置 + 设置项 + 值" : "选择分类查看当前值与设置方法",
		footer: "仅机器人主人可修改设置"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-tile" }, /* @__PURE__ */ React.createElement("small", null, "指令示例"), /* @__PURE__ */ React.createElement("b", { className: "cc-accent" }, example)), !selected && /* @__PURE__ */ React.createElement(Section, {
		title: "设置目录",
		extra: pages.length + " 页"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-list" }, pages.map(({ name, command, group }, i) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-line",
		key: command
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-row" }, /* @__PURE__ */ React.createElement("b", null, /* @__PURE__ */ React.createElement("span", { className: "cc-accent" }, "0", i + 1, " · "), name), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, command)), /* @__PURE__ */ React.createElement("small", null, group.value.map((p) => p.prop === "api_key" ? "密钥" : p.title).join(" · ")))))), (selected ? [selected.group] : []).map((group) => /* @__PURE__ */ React.createElement(Section, {
		key: group.key,
		title: group.title,
		extra: group.value.length + " 项"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-list" }, group.value.map((p) => {
		const value = p.prop === "api_key" ? "已隐藏" : String(p.value ?? "") || "未设置";
		const wide = value.length > 15;
		return /* @__PURE__ */ React.createElement("div", {
			key: p.prop,
			style: changed === p.prop ? {
				background: "var(--tint)",
				borderRadius: 12,
				padding: "12px",
				borderLeft: "4px solid var(--accent)"
			} : void 0,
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