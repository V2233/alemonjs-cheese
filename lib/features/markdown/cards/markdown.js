import _lvy_styles_6db21a6d0e71a77a1fea2258_default from "../../../_virtual/_lvy-styles_6db21a6d0e71a77a1fea2258.js";
import _lvy_styles_ce3a6f3c60fdfd8a013194c0_default from "../../../_virtual/_lvy-styles_ce3a6f3c60fdfd8a013194c0.js";
import _lvy_styles_33b68ed497ea71b8d9ac59e6_default from "../../../_virtual/_lvy-styles_33b68ed497ea71b8d9ac59e6.js";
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
			_lvy_styles_ce3a6f3c60fdfd8a013194c0_default,
			_lvy_styles_6db21a6d0e71a77a1fea2258_default,
			_lvy_styles_33b68ed497ea71b8d9ac59e6_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };