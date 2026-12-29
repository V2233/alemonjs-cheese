import React from "react";

// src/shared/components/Mascot.tsx
const stars = [
	[
		26,
		69,
		6
	],
	[
		192,
		25,
		5
	],
	[
		65,
		19,
		4
	],
	[
		168,
		55,
		3
	],
	[
		15,
		112,
		3
	],
	[
		207,
		91,
		6
	],
	[
		181,
		130,
		4
	]
];
function Spark({ x, y, r, fill = "currentColor" }) {
	return /* @__PURE__ */ React.createElement("path", {
		transform: `translate(${x},${y}) scale(${r / 10})`,
		fill,
		d: "M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12"
	});
}
function Heart() {
	return /* @__PURE__ */ React.createElement("path", {
		d: "M0 17C-9 10-26 1-20-11Q-13-23 0-12Q13-23 20-11C26 1 9 10 0 17Z",
		fill: "#ff7998",
		stroke: "#b64163",
		strokeWidth: "2.5"
	});
}
function Prop({ scene }) {
	if (scene === "love") return /* @__PURE__ */ React.createElement("g", { transform: "scale(1.4)" }, /* @__PURE__ */ React.createElement(Heart, null), /* @__PURE__ */ React.createElement("path", {
		d: "M-15-6q1-5 6-5",
		stroke: "white"
	}));
	if (scene === "rank") return /* @__PURE__ */ React.createElement("g", {
		fill: "#ffc548",
		stroke: "#a56221"
	}, /* @__PURE__ */ React.createElement("path", {
		d: "M-16-14H-28Q-28 1-14 3M16-14H28Q28 1 14 3",
		fill: "none",
		strokeWidth: "5"
	}), /* @__PURE__ */ React.createElement("path", { d: "M-19-20H19Q19 5 4 7V14L13 16V21H-13V16L-4 14V7Q-19 5-19-20Z" }), /* @__PURE__ */ React.createElement("path", {
		d: "M-20-20H20",
		strokeWidth: "6"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-20-20H20",
		stroke: "#ffe791",
		strokeWidth: "3"
	}), /* @__PURE__ */ React.createElement(Spark, {
		x: 0,
		y: -8,
		r: 8,
		fill: "#fff6c4"
	}));
	if (scene === "sky") return /* @__PURE__ */ React.createElement("g", { transform: "rotate(12)" }, /* @__PURE__ */ React.createElement("path", {
		d: "M0-24 9-9 26-6 14 7 16 24 0 16-16 24-14 7-26-6-9-9Z",
		fill: "#ffca51",
		stroke: "#ba722e"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-10-4 -5-5 0-15",
		fill: "none",
		stroke: "#fff7b9",
		strokeWidth: "4"
	}));
	if (scene === "quiz") return /* @__PURE__ */ React.createElement("g", {
		transform: "rotate(-12)",
		stroke: "#854522"
	}, /* @__PURE__ */ React.createElement("rect", {
		x: "-22",
		y: "-23",
		width: "44",
		height: "46",
		rx: "11",
		fill: "#ff955a"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-8-8C-8-20 13-16 8-6Q7-3 0 1V4M0 12V13",
		fill: "none",
		stroke: "white",
		strokeWidth: "6"
	}));
	if (scene === "mint" || scene === "tools") return /* @__PURE__ */ React.createElement("g", { transform: "rotate(8)" }, /* @__PURE__ */ React.createElement("rect", {
		x: "-19",
		y: "-23",
		width: "38",
		height: "46",
		rx: "6",
		fill: "#fff",
		stroke: "#507284"
	}), /* @__PURE__ */ React.createElement("rect", {
		x: "-9",
		y: "-26",
		width: "18",
		height: "8",
		rx: "3",
		fill: "var(--accent)",
		stroke: "none"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-10-2-3 6 11-9",
		fill: "none",
		stroke: "var(--accent)",
		strokeWidth: "5"
	}));
	return /* @__PURE__ */ React.createElement("g", {
		transform: "rotate(-9)",
		stroke: "#b57227"
	}, /* @__PURE__ */ React.createElement("path", {
		d: "M-28-6 12-24Q29-21 28-9V18H-28Z",
		fill: "#ffd250"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-28-6 28-9",
		fill: "none"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M-23-9 11-23",
		stroke: "#fff5a5"
	}), /* @__PURE__ */ React.createElement("g", {
		fill: "#ed992a",
		stroke: "none"
	}, /* @__PURE__ */ React.createElement("circle", {
		cx: "-10",
		cy: "7",
		r: "6"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: "13",
		cy: "0",
		r: "4"
	}), /* @__PURE__ */ React.createElement("ellipse", {
		cx: "10",
		cy: "-15",
		rx: "6",
		ry: "3"
	})));
}
function Mascot({ scene }) {
	const wink = scene === "quiz" || scene === "love";
	return /* @__PURE__ */ React.createElement("svg", {
		className: "cc-hero",
		viewBox: "0 0 220 168",
		xmlns: "http://www.w3.org/2000/svg"
	}, /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", {
		id: "cream",
		x2: "0",
		y2: "1"
	}, /* @__PURE__ */ React.createElement("stop", { stopColor: "#fffef7" }), /* @__PURE__ */ React.createElement("stop", {
		offset: ".77",
		stopColor: "#fff3d9"
	}), /* @__PURE__ */ React.createElement("stop", {
		offset: "1",
		stopColor: "#f7d69f"
	})), /* @__PURE__ */ React.createElement("radialGradient", { id: "blush" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "#ff9283" }), /* @__PURE__ */ React.createElement("stop", {
		offset: "1",
		stopColor: "#ffad99",
		stopOpacity: ".1"
	}))), /* @__PURE__ */ React.createElement("circle", {
		cx: "115",
		cy: "97",
		r: "78",
		fill: "var(--accent)",
		opacity: ".10"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: "115",
		cy: "97",
		r: "83",
		fill: "none",
		stroke: "var(--accent)",
		opacity: ".32",
		strokeDasharray: "2 6"
	}), scene === "sky" && /* @__PURE__ */ React.createElement("path", {
		d: "M49 22A24 24 0 1 0 70 55A24 24 0 0 1 49 22",
		fill: "#ffce55"
	}), stars.map(([x, y, r], i) => /* @__PURE__ */ React.createElement(Spark, {
		key: x,
		x,
		y,
		r,
		fill: i % 2 ? "#ffb438" : "var(--accent)"
	})), /* @__PURE__ */ React.createElement("g", {
		transform: scene === "love" ? "rotate(6 114 94)" : "rotate(-6 114 94)",
		fill: "url(#cream)",
		stroke: "#75442e",
		strokeWidth: "3.2",
		strokeLinejoin: "round",
		strokeLinecap: "round"
	}, /* @__PURE__ */ React.createElement("path", { d: "M75 168Q72 101 113 104Q159 101 155 168Z" }), [65, 160].map((x) => /* @__PURE__ */ React.createElement("g", { key: x }, /* @__PURE__ */ React.createElement("circle", {
		cx: x,
		cy: "60",
		r: "32"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: x,
		cy: "60",
		r: "22",
		fill: "#ffb8a6",
		stroke: "#e39780",
		strokeWidth: "2"
	}), /* @__PURE__ */ React.createElement("path", {
		d: `M${x - 15} 56q5-12 15-11`,
		stroke: "#ffdace",
		fill: "none",
		strokeWidth: "4"
	}))), /* @__PURE__ */ React.createElement("path", {
		d: "M78 118Q110 131 151 116L164 144 139 139Q116 157 77 134Z",
		fill: "var(--accent)"
	}), /* @__PURE__ */ React.createElement("path", { d: "M57 84Q64 51 97 46Q93 38 99 34Q107 44 118 40Q135 32 139 43L130 47Q159 52 169 85C189 113 159 130 113 130C70 130 37 114 57 84Z" }), /* @__PURE__ */ React.createElement("ellipse", {
		cx: "111",
		cy: "111",
		rx: "34",
		ry: "15",
		fill: "#fffefa",
		stroke: "none"
	}), [76, 149].map((x) => /* @__PURE__ */ React.createElement("ellipse", {
		key: x,
		cx: x,
		cy: "103",
		rx: "15",
		ry: "10",
		fill: "url(#blush)",
		stroke: "none"
	})), [87, 136].map((x) => wink && x === 136 ? /* @__PURE__ */ React.createElement("path", {
		key: x,
		d: "M130 92l12-5-10-5",
		fill: "none",
		strokeWidth: "4"
	}) : /* @__PURE__ */ React.createElement("g", {
		key: x,
		stroke: "none"
	}, /* @__PURE__ */ React.createElement("ellipse", {
		cx: x,
		cy: "89",
		rx: "6.6",
		ry: "9.2",
		fill: "#4c332c"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: x - 2,
		cy: "85",
		r: "2.7",
		fill: "white"
	}), /* @__PURE__ */ React.createElement("circle", {
		cx: x + 2,
		cy: "93",
		r: "1.6",
		fill: "#ffcb86"
	}))), /* @__PURE__ */ React.createElement("path", {
		d: "M105 97Q111 94 117 97Q112 106 105 97",
		fill: "#714538",
		strokeWidth: "2"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M103 105Q106 111 111 104Q117 111 120 105",
		fill: "none",
		strokeWidth: "2.5"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M62 100l-17-4M63 106l-15 4M162 100l16-5M161 106l16 4",
		strokeWidth: "2"
	}), scene === "rank" && /* @__PURE__ */ React.createElement("path", {
		d: "M92 46 83 22 103 31 113 11 126 31 145 21 137 47Z",
		fill: "#ffd04d",
		stroke: "#aa6322"
	}), /* @__PURE__ */ React.createElement("g", { transform: "translate(111 143)" }, /* @__PURE__ */ React.createElement(Prop, { scene })), /* @__PURE__ */ React.createElement("ellipse", {
		cx: "81",
		cy: "145",
		rx: "11",
		ry: "10"
	}), /* @__PURE__ */ React.createElement("ellipse", {
		cx: "141",
		cy: "145",
		rx: "11",
		ry: "10"
	})));
}

export { Heart, Mascot, Spark };