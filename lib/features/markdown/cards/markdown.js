import _lvy_styles_e9d411b65eac5bdb3e4e991f_default from "../../../_virtual/_lvy-styles_e9d411b65eac5bdb3e4e991f.js";
import _lvy_styles_43769d6157403ebb92cf484e_default from "../../../_virtual/_lvy-styles_43769d6157403ebb92cf484e.js";
import _lvy_styles_ae21fc1857b506feb459f7ce_default from "../../../_virtual/_lvy-styles_ae21fc1857b506feb459f7ce.js";
import _lvy_styles_37980309937dd0ff4c7ca52a_default from "../../../_virtual/_lvy-styles_37980309937dd0ff4c7ca52a.js";
import { getTime, hexToRgb } from "../../../shared/utils/index.js";
import config_default from "../../../app/config.js";
import { Container, HeaderBox, Item, TabLable, Template } from "../../../shared/components/common.js";
import { LinkStyleSheet } from "jsxp";
import React from "react";

// src/features/markdown/cards/markdown.tsx
/**
* @param param0
* @returns
*/
function App({ data, theme }) {
	const currentTime = getTime();
	const themeCfg = config_default.getConfig("theme");
	const maskColor = hexToRgb(themeCfg.mask_color, themeCfg.mask_opacity < .5 ? .3 : themeCfg.mask_opacity - .2);
	const outerCss = `
        <style>       
        .markdown-body[data-theme="custom"] {
            --bgColor-muted: ${maskColor};
            --bgColor-attention-muted: ${maskColor};
            --bgColor-neutral-muted: ${maskColor};
        }
        </style>
    `;
	return /* @__PURE__ */ React.createElement(Template, {
		theme,
		styleSheet: [_lvy_styles_e9d411b65eac5bdb3e4e991f_default, _lvy_styles_37980309937dd0ff4c7ca52a_default],
		globalStyle: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(LinkStyleSheet, { src: _lvy_styles_ae21fc1857b506feb459f7ce_default }), /* @__PURE__ */ React.createElement("div", { dangerouslySetInnerHTML: { __html: outerCss } }), /* @__PURE__ */ React.createElement(LinkStyleSheet, { src: _lvy_styles_43769d6157403ebb92cf484e_default }))
	}, /* @__PURE__ */ React.createElement(Container, null, /* @__PURE__ */ React.createElement(HeaderBox, {
		title: data.title || "Markdown",
		description: data.description
	}), /* @__PURE__ */ React.createElement("div", { className: "data_box" }, /* @__PURE__ */ React.createElement(TabLable, { text: currentTime }), /* @__PURE__ */ React.createElement("div", { className: "list" }, /* @__PURE__ */ React.createElement(Item, {
		classname: "itemOne",
		style: { width: "calc(100% - 10px)" }
	}, /* @__PURE__ */ React.createElement("div", {
		className: "markdown-body w-full",
		"data-theme": themeCfg.model
	}, /* @__PURE__ */ React.createElement("div", { dangerouslySetInnerHTML: { __html: data.html } }), /* @__PURE__ */ React.createElement("script", { type: "module" }, "` import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.esm.min.mjs'; mermaid.initialize(", "); `")))))));
}

export { App as default };