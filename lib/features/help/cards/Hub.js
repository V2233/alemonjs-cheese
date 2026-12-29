import { BannerArt } from "../../../shared/components/BannerArt.js";
import { helpDirectory } from "../directory.js";
import React from "react";

// src/features/help/cards/Hub.tsx
function Hub({ avatars }) {
	const rows = helpDirectory(avatars);
	return /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gap: 10
	} }, rows.slice(0, 3).map(({ name, title, desc, color, light, command }, i) => /* @__PURE__ */ React.createElement("div", {
		key: name,
		style: {
			position: "relative",
			overflow: "hidden",
			borderRadius: 16,
			padding: "11px 17px",
			color: "white",
			background: `linear-gradient(105deg,${color} 30%,${light})`
		}
	}, /* @__PURE__ */ React.createElement(BannerArt, { name }), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 22 } }, title), /* @__PURE__ */ React.createElement("i", { style: {
		marginLeft: 12,
		opacity: .75,
		fontFamily: "Georgia"
	} }, "/ 0", i + 1), /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 14,
		marginBottom: 6
	} }, desc), /* @__PURE__ */ React.createElement("b", { style: {
		display: "inline-block",
		background: "#fff",
		fontSize: 14,
		borderRadius: 7,
		padding: "2px 10px",
		color
	} }, command)))), /* @__PURE__ */ React.createElement("div", { className: "cc-grid" }, rows.slice(3).map(({ name, title, command, color }) => /* @__PURE__ */ React.createElement("div", {
		key: name,
		className: "cc-tile"
	}, /* @__PURE__ */ React.createElement("b", { style: {
		display: "flex",
		gap: 8,
		alignItems: "center"
	} }, /* @__PURE__ */ React.createElement("svg", {
		viewBox: "0 0 24 24",
		width: "24",
		height: "24",
		fill: "none",
		stroke: color,
		strokeWidth: "2",
		strokeLinejoin: "round"
	}, /* @__PURE__ */ React.createElement("path", { d: name === "素材" ? "M2 7L12 2L22 7L12 12ZM2 7V17L12 22L22 17V7M12 12V22M7 4.5L17 9.5" : "M4 20L9 19L21 7L17 3L5 15ZM14 6L18 10M4 5H10M4 9H7M14 20H21" })), title), /* @__PURE__ */ React.createElement("small", null, command)))));
}

export { Hub };