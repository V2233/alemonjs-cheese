import _lvy_styles_a441bf3a6af9d2628bc9f929_default from "../../../_virtual/_lvy-styles_a441bf3a6af9d2628bc9f929.js";
import _lvy_styles_3d2e632a05c96a94ebf0d543_default from "../../../_virtual/_lvy-styles_3d2e632a05c96a94ebf0d543.js";
import _lvy_styles_0e4c3713de9c73da15d4969a_default from "../../../_virtual/_lvy-styles_0e4c3713de9c73da15d4969a.js";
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
			_lvy_styles_3d2e632a05c96a94ebf0d543_default,
			_lvy_styles_a441bf3a6af9d2628bc9f929_default,
			_lvy_styles_0e4c3713de9c73da15d4969a_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };