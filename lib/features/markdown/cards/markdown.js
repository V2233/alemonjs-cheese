import _lvy_styles_0c4ffb1b7728ff2bf58f25de_default from "../../../_virtual/_lvy-styles_0c4ffb1b7728ff2bf58f25de.js";
import _lvy_styles_ea622335ba59a3d0648e8fc4_default from "../../../_virtual/_lvy-styles_ea622335ba59a3d0648e8fc4.js";
import _lvy_styles_a839ca5f0c08ba80aa3f1808_default from "../../../_virtual/_lvy-styles_a839ca5f0c08ba80aa3f1808.js";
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
			_lvy_styles_ea622335ba59a3d0648e8fc4_default,
			_lvy_styles_0c4ffb1b7728ff2bf58f25de_default,
			_lvy_styles_a839ca5f0c08ba80aa3f1808_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };