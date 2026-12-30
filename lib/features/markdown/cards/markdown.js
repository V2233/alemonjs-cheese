import _lvy_styles_80ceee9af1b1ebb22781e989_default from "../../../_virtual/_lvy-styles_80ceee9af1b1ebb22781e989.js";
import _lvy_styles_5259e688ef76d06cc6829cf9_default from "../../../_virtual/_lvy-styles_5259e688ef76d06cc6829cf9.js";
import _lvy_styles_53dc23f073ace5118deba3e3_default from "../../../_virtual/_lvy-styles_53dc23f073ace5118deba3e3.js";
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
			_lvy_styles_5259e688ef76d06cc6829cf9_default,
			_lvy_styles_80ceee9af1b1ebb22781e989_default,
			_lvy_styles_53dc23f073ace5118deba3e3_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };