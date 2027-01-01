import _lvy_styles_8514a86eb1f22a97c507645e_default from "../../../_virtual/_lvy-styles_8514a86eb1f22a97c507645e.js";
import _lvy_styles_e824c0630ead53b0571e7f0a_default from "../../../_virtual/_lvy-styles_e824c0630ead53b0571e7f0a.js";
import _lvy_styles_bc1313f454312e902f0ce484_default from "../../../_virtual/_lvy-styles_bc1313f454312e902f0ce484.js";
import config_default from "../../../app/config.js";
import { getTime } from "../../../shared/utils/index.js";
import { CardPage } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/markdown/cards/markdown.tsx
function Markdown({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "tools",
		logo: data.avatar,
		title: data.title || "Markdown",
		meta: data.description || getTime(/* @__PURE__ */ new Date(), "YYYY.MM.DD HH:mm"),
		styles: [
			_lvy_styles_e824c0630ead53b0571e7f0a_default,
			_lvy_styles_8514a86eb1f22a97c507645e_default,
			_lvy_styles_bc1313f454312e902f0ce484_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };