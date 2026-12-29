import { Avatar, CardPage, Section } from "../../../shared/components/CardPage.js";
import React from "react";

// src/features/meme/cards/meme_qs.tsx
function MemeQs({ data: d }) {
	const playing = !!d.choices;
	const title = playing ? "看图识梗" : d.correct ? "答对啦！" : "答案揭晓";
	const meta = playing && d.seconds != null ? `${d.level} · 限时 ${d.seconds} 秒 · 答对 +${d.points} 分` : playing ? d.tip : "本轮结束";
	const long = d.choices?.some((x) => Array.from(x.title).length > 16);
	return /* @__PURE__ */ React.createElement(CardPage, {
		scene: playing ? "quiz" : d.correct ? "rank" : "quiz",
		title,
		meta,
		footer: playing ? "首个有效回答计分 · 序号从 0 开始" : "发送「结束」可停止竞答"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel cc-center",
		style: { padding: 10 }
	}, /* @__PURE__ */ React.createElement("img", {
		style: {
			display: "block",
			width: "100%",
			maxHeight: 430,
			objectFit: "contain",
			borderRadius: 12
		},
		src: d.url
	}), !playing && d.answer && /* @__PURE__ */ React.createElement("div", { style: { padding: "16px 0 8px" } }, /* @__PURE__ */ React.createElement("small", null, "正确答案"), /* @__PURE__ */ React.createElement("div", { className: "cc-title" }, d.answer))), playing ? /* @__PURE__ */ React.createElement(Section, {
		title: "你认出这个梗了吗？",
		extra: d.choices.length + " 选 1"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-grid",
		style: long ? { gridTemplateColumns: "1fr" } : {}
	}, d.choices.map((choice, i) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-tile cc-row",
		key: i,
		style: {
			padding: "10px 12px",
			justifyContent: "flex-start"
		}
	}, /* @__PURE__ */ React.createElement("span", { className: "cc-bullet" }, i), /* @__PURE__ */ React.createElement("b", null, choice.title)))), /* @__PURE__ */ React.createElement("div", { className: "cc-note cc-center" }, d.tip.includes("按钮") ? "点击下方按钮或直接回复序号" : "直接回复选项序号")) : /* @__PURE__ */ React.createElement("div", {
		className: "cc-panel cc-row",
		style: { marginTop: 15 }
	}, /* @__PURE__ */ React.createElement(Avatar, {
		src: d.avatar,
		name: d.name || "我",
		size: 48
	}), d.score != null ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", null, d.name), /* @__PURE__ */ React.createElement("div", { className: "cc-muted" }, "当前 ", d.score, " 分 · ", d.interval, " 秒后下一题")), /* @__PURE__ */ React.createElement("b", { className: "cc-score" }, d.correct ? "+" + d.points : "本轮未得分")) : /* @__PURE__ */ React.createElement("div", { style: { whiteSpace: "pre-wrap" } }, d.tip)));
}

export { MemeQs as default };