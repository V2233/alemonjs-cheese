import _lvy_styles_62002095d57564c4db88948b_default from "../../../_virtual/_lvy-styles_62002095d57564c4db88948b.js";
import _lvy_styles_fbf5e242ae6225cd8ced153c_default from "../../../_virtual/_lvy-styles_fbf5e242ae6225cd8ced153c.js";
import _lvy_styles_2f05275a81787cbf357bf176_default from "../../../_virtual/_lvy-styles_2f05275a81787cbf357bf176.js";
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
			_lvy_styles_fbf5e242ae6225cd8ced153c_default,
			_lvy_styles_62002095d57564c4db88948b_default,
			_lvy_styles_2f05275a81787cbf357bf176_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };