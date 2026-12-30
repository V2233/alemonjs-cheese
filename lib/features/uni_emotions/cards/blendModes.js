import { CardPage } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/uni_emotions/cards/blendModes.tsx
function Preview({ mode }) {
	return /* @__PURE__ */ React.createElement("div", { style: {
		position: "relative",
		isolation: "isolate",
		overflow: "hidden",
		borderRadius: 12,
		background: "linear-gradient(#526edf,#ffc8ae 70%)"
	} }, /* @__PURE__ */ React.createElement("svg", {
		viewBox: "0 0 240 82",
		style: {
			display: "block",
			width: "100%"
		}
	}, /* @__PURE__ */ React.createElement("circle", {
		cx: "166",
		cy: "36",
		r: "23",
		fill: "#fff2a6"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M0 61L57 21L130 70L207 38L240 53V82H0Z",
		fill: "#5461a6"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M0 38Q72 93 152 58T240 63V82H0Z",
		fill: "#202854"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M0 69Q68 60 130 73T240 66V82H0Z",
		fill: "#6fcacc"
	})), /* @__PURE__ */ React.createElement("div", { style: {
		position: "absolute",
		inset: 0,
		opacity: .82,
		background: "linear-gradient(115deg,#ff667c,#ffcc57 43%,#3984fa 85%)",
		mixBlendMode: mode
	} }));
}
function BlendModes({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "tools",
		title: "混合模式",
		meta: `第 ${data.page} / ${data.pages} 页 · 当前 ${data.current}`,
		footer: "点选下方模式切换效果 · 翻页不会更改设置"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-grid" }, data.items.map((item) => /* @__PURE__ */ React.createElement("div", {
		key: item.id,
		className: "cc-tile",
		style: item.active ? {
			borderColor: "var(--accent)",
			background: "var(--tint)"
		} : void 0
	}, /* @__PURE__ */ React.createElement(Preview, { mode: item.name }), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: {
			margin: "12px 0 4px",
			gap: 6
		}
	}, /* @__PURE__ */ React.createElement("span", { className: "cc-bullet" }, item.id), /* @__PURE__ */ React.createElement("b", { className: "cc-text" }, item.desc), item.active && /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, "使用中")), /* @__PURE__ */ React.createElement("div", {
		className: "cc-accent",
		style: {
			fontSize: 14,
			marginBottom: 5
		}
	}, item.name), /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, item.detail)))));
}

export { BlendModes as default };