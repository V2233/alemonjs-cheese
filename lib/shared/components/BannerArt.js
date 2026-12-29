import { Heart, Spark } from "./Mascot.js";
import React from "react";

// src/shared/components/BannerArt.tsx
function BannerArt({ name }) {
	return /* @__PURE__ */ React.createElement("svg", {
		viewBox: "0 0 200 110",
		style: {
			position: "absolute",
			right: 0,
			top: 0,
			height: "100%",
			width: "45%"
		},
		"aria-hidden": "true"
	}, /* @__PURE__ */ React.createElement("circle", {
		cx: "122",
		cy: "58",
		r: "77",
		fill: "#ffffff12"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: "122",
		cy: "58",
		r: "58",
		fill: "#ffffff18"
	}), name === "运势" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", {
		d: "M116 12A38 38 0 1 0 153 62Q99 67 116 12",
		fill: "#ffdf86"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M16 111Q25 86 48 94Q75 61 100 95Q121 78 139 89Q153 64 176 78Q196 58 215 77V115Z",
		fill: "#d3efff",
		opacity: ".7"
	}), /* @__PURE__ */ React.createElement("g", { transform: "translate(130 53) rotate(14)" }, /* @__PURE__ */ React.createElement("path", {
		d: "M-26-18L-13-32H13L26-18V43H-26Z",
		fill: "#eb6064",
		stroke: "#ffe6a2",
		strokeWidth: "3"
	}), /* @__PURE__ */ React.createElement("rect", {
		x: "-18",
		y: "-11",
		width: "36",
		height: "47",
		rx: "4",
		fill: "#fff5d9"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M0-18Q-30-55-31-29Q-28-15 0-18Q30-55 31-29Q27-15 0-18Z",
		fill: "none",
		stroke: "#ffd67c",
		strokeWidth: "4"
	}), /* @__PURE__ */ React.createElement("text", {
		y: "23",
		fontSize: "28",
		fontWeight: "900",
		textAnchor: "middle",
		fill: "#b23042"
	}, "御"))) : name === "识梗" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("g", {
		transform: "translate(96 53) rotate(-12)",
		stroke: "#57282a",
		strokeWidth: "3.5",
		strokeLinejoin: "round"
	}, /* @__PURE__ */ React.createElement("path", {
		d: "M-44-14Q-44-32-23-32H26Q45-32 45-14V14Q45 31 25 31H-8L-32 44L-28 30Q-44 29-44 14Z",
		fill: "#ffde70"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-27-16L-12-8L-27-3M24-16L11-8L24-3",
		fill: "none",
		strokeLinecap: "round"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-16 4H16Q0 36-16 4",
		fill: "#fc797b"
	})), /* @__PURE__ */ React.createElement("g", { transform: "translate(150 53) rotate(12)" }, /* @__PURE__ */ React.createElement("circle", {
		r: "33",
		fill: "#fff8e9",
		stroke: "#6e3033",
		strokeWidth: "3"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-12-10C-12-29 19-25 12-7Q10-3 1 2V6",
		stroke: "#e76435",
		strokeWidth: "8",
		fill: "none",
		strokeLinecap: "round"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: "1",
		cy: "18",
		r: "5",
		fill: "#e76435"
	}))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("g", {
		transform: "translate(114 62) rotate(-11)",
		stroke: "#923c5b",
		strokeWidth: "2.5",
		strokeLinejoin: "round"
	}, /* @__PURE__ */ React.createElement("rect", {
		x: "-49",
		y: "-29",
		width: "98",
		height: "61",
		rx: "7",
		fill: "#fff0da"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-46 29L0-4L46 29",
		fill: "#ffd5cb"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-47-26L-4 7Q0 10 4 7L47-26",
		fill: "#fffaf0"
	}), /* @__PURE__ */ React.createElement("g", { transform: "translate(0 6) scale(.74)" }, /* @__PURE__ */ React.createElement(Heart, null))), /* @__PURE__ */ React.createElement("g", { transform: "translate(157 25) rotate(18) scale(.85)" }, /* @__PURE__ */ React.createElement(Heart, null)), /* @__PURE__ */ React.createElement("g", { transform: "translate(58 30) rotate(-20) scale(.44)" }, /* @__PURE__ */ React.createElement(Heart, null))), [
		[
			37,
			53,
			6
		],
		[
			65,
			10,
			4
		],
		[
			174,
			89,
			6
		],
		[
			189,
			30,
			4
		],
		[
			53,
			84,
			3
		]
	].map(([x, y, r]) => /* @__PURE__ */ React.createElement(Spark, {
		key: x,
		x,
		y,
		r,
		fill: "#fff6c2"
	})));
}

export { BannerArt };