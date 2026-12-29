import _lvy_styles_e9d411b65eac5bdb3e4e991f_default from "../../_virtual/_lvy-styles_e9d411b65eac5bdb3e4e991f.js";
import { getTime } from "../utils/index.js";
import { Container, DataBox, HeaderBox, Item, TabLable, Template } from "./common.js";
import React from "react";

// src/shared/components/qrcode.tsx
/**
* 二维码生成
* @param param0
* @returns
*/
function App({ data, theme }) {
	const currentTime = getTime();
	return /* @__PURE__ */ React.createElement(Template, {
		styleSheet: [_lvy_styles_e9d411b65eac5bdb3e4e991f_default],
		theme
	}, /* @__PURE__ */ React.createElement(Container, null, /* @__PURE__ */ React.createElement(HeaderBox, {
		title: data.title,
		description: data.desc,
		avatar: data.avatar
	}), /* @__PURE__ */ React.createElement(DataBox, null, /* @__PURE__ */ React.createElement(TabLable, { text: currentTime }), /* @__PURE__ */ React.createElement("div", { className: "list" }, /* @__PURE__ */ React.createElement(Item, { classname: "itemOne" }, /* @__PURE__ */ React.createElement("img", {
		className: "w-auto rounded-s",
		src: data.url
	}))))));
}

export { App as default };