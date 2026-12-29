import _lvy_styles_e9d411b65eac5bdb3e4e991f_default from "../../_virtual/_lvy-styles_e9d411b65eac5bdb3e4e991f.js";
import { getTime } from "../utils/index.js";
import { Container, HeaderBox, Item, TabLable, Template } from "./common.js";
import React from "react";

// src/shared/components/html_template.tsx
/**
* @param param0
* @returns
*/
function App({ data, theme }) {
	const currentTime = getTime();
	return /* @__PURE__ */ React.createElement(Template, {
		theme,
		styleSheet: [_lvy_styles_e9d411b65eac5bdb3e4e991f_default]
	}, /* @__PURE__ */ React.createElement(Container, null, /* @__PURE__ */ React.createElement(HeaderBox, {
		title: data.title || "HTML",
		description: data.description
	}), /* @__PURE__ */ React.createElement("div", { className: "data_box" }, /* @__PURE__ */ React.createElement(TabLable, { text: currentTime }), /* @__PURE__ */ React.createElement("div", { className: "list" }, /* @__PURE__ */ React.createElement(Item, {
		classname: "itemOne",
		style: {
			width: "calc(100% - 10px)",
			...data.style
		}
	}, /* @__PURE__ */ React.createElement("div", { dangerouslySetInnerHTML: { __html: data.html } }))))));
}

export { App as default };