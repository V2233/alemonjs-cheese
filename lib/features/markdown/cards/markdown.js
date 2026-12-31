import _lvy_styles_c76fbae9fa3c6123c950d3ea_default from "../../../_virtual/_lvy-styles_c76fbae9fa3c6123c950d3ea.js";
import _lvy_styles_38f1f8ba08b257ea6245c52a_default from "../../../_virtual/_lvy-styles_38f1f8ba08b257ea6245c52a.js";
import _lvy_styles_9e69261282c732cf99f7205c_default from "../../../_virtual/_lvy-styles_9e69261282c732cf99f7205c.js";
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
			_lvy_styles_38f1f8ba08b257ea6245c52a_default,
			_lvy_styles_c76fbae9fa3c6123c950d3ea_default,
			_lvy_styles_9e69261282c732cf99f7205c_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };