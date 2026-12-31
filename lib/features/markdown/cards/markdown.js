import _lvy_styles_894fa3ab7ddc7c343e2367ac_default from "../../../_virtual/_lvy-styles_894fa3ab7ddc7c343e2367ac.js";
import _lvy_styles_870b3d7f23c33fc7367d6d74_default from "../../../_virtual/_lvy-styles_870b3d7f23c33fc7367d6d74.js";
import _lvy_styles_d53e91201c6f834e8670ab95_default from "../../../_virtual/_lvy-styles_d53e91201c6f834e8670ab95.js";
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
			_lvy_styles_870b3d7f23c33fc7367d6d74_default,
			_lvy_styles_894fa3ab7ddc7c343e2367ac_default,
			_lvy_styles_d53e91201c6f834e8670ab95_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };