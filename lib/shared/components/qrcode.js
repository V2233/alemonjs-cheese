import { getTime } from "../utils/index.js";
import { CardPage } from "./CardPage.js";
import React from "react";

// src/shared/components/qrcode.tsx
function QRCode({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "tools",
		title: data.title,
		meta: data.desc,
		logo: data.avatar,
		footer: getTime()
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel cc-center",
		style: {
			background: "#fff",
			padding: 26
		}
	}, /* @__PURE__ */ React.createElement("img", {
		src: data.url,
		style: {
			maxWidth: "100%",
			display: "block",
			margin: "auto",
			imageRendering: "pixelated"
		}
	})));
}

export { QRCode as default };