import { MaterialHelp } from "../../materials/cards/help.js";
import { CardPage, Section } from "../../../shared/components/CardPage.js";
import { pluginInfo } from "../../../package.js";
import { join } from "node:path";
import React from "react";

// src/features/help/cards/help.tsx
function Help({ data: d }) {
	const dedicated = d.materials && !d.list.length;
	const builtin = d.logo_img === join(pluginInfo.PUBLIC_PATH, "cheese.png");
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: dedicated ? "mint" : "menu",
		title: d.title,
		meta: dedicated ? "查看素材状态，按需管理素材包" : builtin ? "选一个玩法，今天也一起玩吧" : d.desc,
		logo: builtin ? void 0 : d.logo_img,
		width: d.width,
		footer: d.logo || "发送指令或点击下方按钮"
	}, d.list.map((group, i) => /* @__PURE__ */ React.createElement(Section, {
		title: group.title,
		extra: group.desc || String(group.list.length).padStart(2, "0") + " 项",
		key: i
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-grid" }, group.list.map((p, j) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-tile",
		key: j,
		style: { gridColumn: group.list.length % 2 && j === group.list.length - 1 ? "1/-1" : void 0 }
	}, /* @__PURE__ */ React.createElement("b", null, /* @__PURE__ */ React.createElement("span", {
		className: "cc-accent",
		style: { marginRight: 6 }
	}, "·"), p.label), /* @__PURE__ */ React.createElement("small", null, p.desc)))))), d.materials && /* @__PURE__ */ React.createElement(MaterialHelp, null));
}

export { Help as default };