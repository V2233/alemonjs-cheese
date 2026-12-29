import _lvy_styles_7738bd6818d41cfd090ade10_default from "../../../_virtual/_lvy-styles_7738bd6818d41cfd090ade10.js";
import _lvy_styles_27dfad849b1131d89fcb8ca0_default from "../../../_virtual/_lvy-styles_27dfad849b1131d89fcb8ca0.js";
import _lvy_styles_8f4cb4a73695ae0b87e1d841_default from "../../../_virtual/_lvy-styles_8f4cb4a73695ae0b87e1d841.js";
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
			_lvy_styles_27dfad849b1131d89fcb8ca0_default,
			_lvy_styles_7738bd6818d41cfd090ade10_default,
			_lvy_styles_8f4cb4a73695ae0b87e1d841_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };