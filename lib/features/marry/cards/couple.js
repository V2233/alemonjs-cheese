import { Avatar, CardPage } from "../../../shared/components/CardPage.js";
import { Heart, Spark } from "../../../shared/components/Mascot.js";
import { getTime } from "../../../shared/utils/index.js";
import React from "react";

// src/features/marry/cards/couple.tsx
function Couple({ data: d }) {
	const start = d.createdAt && d.createdAt >= 0xe8d4a51000 && d.createdAt <= Date.now() ? new Date(d.createdAt) : void 0;
	const day = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5;
	const days = start ? 1 + day(/* @__PURE__ */ new Date()) - day(start) : 0;
	return /* @__PURE__ */ React.createElement(CardPage, {
		title: "今日缘分",
		banner: true,
		scene: "love",
		meta: start ? "相遇于 " + getTime(start, "YYYY.MM.DD") : "两个人的心动记录",
		footer: "今天也要好好相处呀"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel cc-center cc-postcard",
		style: {
			padding: "30px 22px",
			background: "linear-gradient(165deg,var(--paper) 45%,var(--tint))"
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gridTemplateColumns: "1fr 75px 1fr",
		alignItems: "start"
	} }, d.people.map((person, i) => /* @__PURE__ */ React.createElement(React.Fragment, { key: i }, i === 1 && /* @__PURE__ */ React.createElement("svg", {
		style: { marginTop: 8 },
		viewBox: "0 0 80 80"
	}, /* @__PURE__ */ React.createElement("g", { transform: "translate(40 40) rotate(-9)" }, /* @__PURE__ */ React.createElement(Heart, null)), /* @__PURE__ */ React.createElement(Spark, {
		x: 14,
		y: 19,
		r: 6,
		fill: "#ffc446"
	}), /* @__PURE__ */ React.createElement(Spark, {
		x: 66,
		y: 59,
		r: 4,
		fill: "var(--accent)"
	})), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement(Avatar, {
		src: person.avatar,
		name: person.name,
		size: 96
	}), /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 20,
		fontWeight: 700,
		marginTop: 12
	} }, person.name))))), /* @__PURE__ */ React.createElement("div", { style: {
		margin: "22px 0",
		borderTop: "2px dashed var(--line)"
	} }), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: { justifyContent: "space-evenly" }
	}, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, "我们的亲密值"), /* @__PURE__ */ React.createElement("div", {
		className: "cc-big",
		style: { margin: "8px 0 15px" }
	}, Number(d.favor.toFixed(2)))), start && /* @__PURE__ */ React.createElement("div", { style: {
		borderLeft: "1px solid var(--line)",
		paddingLeft: 28
	} }, /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, "相伴天数"), /* @__PURE__ */ React.createElement("div", {
		className: "cc-big",
		style: { margin: "8px 0 15px" }
	}, days, /* @__PURE__ */ React.createElement("small", null, " 天"))))));
}

export { Couple as default };