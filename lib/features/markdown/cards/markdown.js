import _lvy_styles_e878b9f981017c7d339c43a9_default from "../../../_virtual/_lvy-styles_e878b9f981017c7d339c43a9.js";
import _lvy_styles_175385e0d91524c92c47f2c5_default from "../../../_virtual/_lvy-styles_175385e0d91524c92c47f2c5.js";
import _lvy_styles_02d36683abf8bd3340a35061_default from "../../../_virtual/_lvy-styles_02d36683abf8bd3340a35061.js";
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
			_lvy_styles_175385e0d91524c92c47f2c5_default,
			_lvy_styles_e878b9f981017c7d339c43a9_default,
			_lvy_styles_02d36683abf8bd3340a35061_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };