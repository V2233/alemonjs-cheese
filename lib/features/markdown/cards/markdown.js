import _lvy_styles_488a37dd7c532838a0c2d3f9_default from "../../../_virtual/_lvy-styles_488a37dd7c532838a0c2d3f9.js";
import _lvy_styles_89f4d69a423660c768de7eab_default from "../../../_virtual/_lvy-styles_89f4d69a423660c768de7eab.js";
import _lvy_styles_b18cc1bd800f04578616c11a_default from "../../../_virtual/_lvy-styles_b18cc1bd800f04578616c11a.js";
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
			_lvy_styles_89f4d69a423660c768de7eab_default,
			_lvy_styles_488a37dd7c532838a0c2d3f9_default,
			_lvy_styles_b18cc1bd800f04578616c11a_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };