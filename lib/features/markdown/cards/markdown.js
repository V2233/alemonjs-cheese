import _lvy_styles_62b885b2ece7e54cb7c9f8d6_default from "../../../_virtual/_lvy-styles_62b885b2ece7e54cb7c9f8d6.js";
import _lvy_styles_14a8ceda96d47820a5a306b4_default from "../../../_virtual/_lvy-styles_14a8ceda96d47820a5a306b4.js";
import _lvy_styles_69feaec1d9b5813d5dcedb08_default from "../../../_virtual/_lvy-styles_69feaec1d9b5813d5dcedb08.js";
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
			_lvy_styles_14a8ceda96d47820a5a306b4_default,
			_lvy_styles_62b885b2ece7e54cb7c9f8d6_default,
			_lvy_styles_69feaec1d9b5813d5dcedb08_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };