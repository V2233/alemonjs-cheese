import _lvy_styles_4f719c2193818d16664f5624_default from "../../../_virtual/_lvy-styles_4f719c2193818d16664f5624.js";
import _lvy_styles_546ace0c0cdd626e7e0f4227_default from "../../../_virtual/_lvy-styles_546ace0c0cdd626e7e0f4227.js";
import _lvy_styles_fd76414ef27d99f925936646_default from "../../../_virtual/_lvy-styles_fd76414ef27d99f925936646.js";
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
			_lvy_styles_546ace0c0cdd626e7e0f4227_default,
			_lvy_styles_4f719c2193818d16664f5624_default,
			_lvy_styles_fd76414ef27d99f925936646_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };