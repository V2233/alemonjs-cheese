import _lvy_styles_3552493557c18916f805ae98_default from "../../../_virtual/_lvy-styles_3552493557c18916f805ae98.js";
import _lvy_styles_26350bb3b51e89170baf1384_default from "../../../_virtual/_lvy-styles_26350bb3b51e89170baf1384.js";
import _lvy_styles_17f6077e26ecef2f41e15fde_default from "../../../_virtual/_lvy-styles_17f6077e26ecef2f41e15fde.js";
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
			_lvy_styles_26350bb3b51e89170baf1384_default,
			_lvy_styles_3552493557c18916f805ae98_default,
			_lvy_styles_17f6077e26ecef2f41e15fde_default
		],
		footer: "奶酪排版"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-document" }, /* @__PURE__ */ React.createElement("article", {
		className: "markdown-body",
		"data-theme": config_default.getConfig("theme").model,
		dangerouslySetInnerHTML: { __html: data.html }
	})));
}

export { Markdown as default };