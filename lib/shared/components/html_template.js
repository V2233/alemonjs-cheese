import { getTime } from "../utils/index.js";
import { CardPage } from "./CardPage.js";
import React from "react";

// src/shared/components/html_template.tsx
function HtmlCard({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "tools",
		logo: data.avatar,
		title: data.title || "HTML",
		meta: data.description || getTime(/* @__PURE__ */ new Date(), "YYYY.MM.DD HH:mm"),
		footer: "奶酪图表"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel cc-document",
		style: {
			background: "#fff",
			color: "#21324b",
			...data.style
		},
		dangerouslySetInnerHTML: { __html: data.html }
	}));
}

export { HtmlCard as default };