import { Avatar, CardPage } from "../../../shared/components/CardPage.js";
import { Heart, Spark } from "../../../shared/components/Mascot.js";
import { getTime } from "../../../shared/utils/index.js";
import React from "react";

// src/features/marry/cards/couple.tsx
function Couple({ data: d }) {
	const start = d.createdAt && d.createdAt >= 0xe8d4a51000 && d.createdAt <= Date.now() ? new Date(d.createdAt) : void 0;
	const day = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5;
	const days = start ? 1 + day(/* @__PURE__ */ new Date()) - day(start) : 0;
	const goodbye = d.kind === "farewell";
	return /* @__PURE__ */ React.createElement(CardPage, {
		title: goodbye ? "相伴纪念" : d.kind === "new" ? "今日结缘" : "今日缘分",
		banner: true,
		scene: "love",
		meta: goodbye ? (start ? getTime(start, "YYYY.MM.DD") + " — " : "结束于 ") + getTime(new Date(d.endedAt), "YYYY.MM.DD") : start ? "相遇于 " + getTime(start, "YYYY.MM.DD") : "两个人的心动记录",
		footer: goodbye ? "这段缘分已落幕" : d.kind === "new" ? "从今天起，一起写下新的故事" : "今天也要好好相处呀"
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
	}, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, goodbye ? "最终亲密值" : "我们的亲密值"), /* @__PURE__ */ React.createElement("div", {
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
function Agreement({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "love",
		title: "离婚协议书",
		meta: "等待确认 · 关系仍然有效",
		footer: "如要继续，请手动发送 /确认离婚"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel" }, [
		["甲方", data.a],
		["乙方", data.b],
		["当前亲密值", data.favor]
	].map(([label, value]) => /* @__PURE__ */ React.createElement("div", {
		key: label,
		className: "cc-row",
		style: {
			padding: "12px 0",
			borderBottom: "1px dashed var(--line)"
		}
	}, /* @__PURE__ */ React.createElement("span", {
		className: "cc-muted",
		style: { minWidth: 100 }
	}, label), /* @__PURE__ */ React.createElement("b", {
		className: "cc-text",
		style: {
			textAlign: "right",
			overflowWrap: "anywhere"
		}
	}, value))), /* @__PURE__ */ React.createElement("p", {
		className: "cc-accent",
		style: {
			marginTop: 20,
			fontWeight: 700
		}
	}, "确认后将解除关系，亲密值清零。")));
}
function Favor({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: "love",
		title: data.milestone,
		meta: "本次冷却 " + data.seconds + " 秒",
		footer: "发送 /我对象呢 查看相伴天数"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-center" }, /* @__PURE__ */ React.createElement("b", { style: { overflowWrap: "anywhere" } }, data.names), /* @__PURE__ */ React.createElement("div", {
		className: "cc-row",
		style: {
			marginTop: 20,
			justifyContent: "space-evenly"
		}
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-center" }, /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, "当前亲密值"), /* @__PURE__ */ React.createElement("div", { className: "cc-big" }, data.favor)), /* @__PURE__ */ React.createElement("svg", {
		width: "54",
		height: "54",
		viewBox: "-40 -40 80 80"
	}, /* @__PURE__ */ React.createElement(Heart, null)), /* @__PURE__ */ React.createElement("div", { className: "cc-center" }, /* @__PURE__ */ React.createElement("div", { className: "cc-caption" }, "本次变化"), /* @__PURE__ */ React.createElement("div", { className: "cc-big" }, data.change)))));
}

export { Agreement, Favor, Couple as default };