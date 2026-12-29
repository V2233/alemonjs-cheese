import _lvy_styles_054d054014471388e80cc272_default from "../../../_virtual/_lvy-styles_054d054014471388e80cc272.js";
import _lvy_styles_8d71beb3f48fb4e3f93d398b_default from "../../../_virtual/_lvy-styles_8d71beb3f48fb4e3f93d398b.js";
import _lvy_styles_b348ed81e727dda7c0d1503c_default from "../../../_virtual/_lvy-styles_b348ed81e727dda7c0d1503c.js";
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
			_lvy_styles_8d71beb3f48fb4e3f93d398b_default,
			_lvy_styles_054d054014471388e80cc272_default,
			_lvy_styles_b348ed81e727dda7c0d1503c_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };