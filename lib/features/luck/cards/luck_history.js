import { Avatar, CardPage, Section } from "../../../shared/components/CardPage.js";
import { getTime } from "../../../shared/utils/index.js";
import React from "react";

// src/features/luck/cards/luck_history.tsx
function LuckHistory({ data: d }) {
	const records = d.playerData.filter(({ id }) => d.fortuneList[id]).slice(-7).map(({ ts, id }) => ({
		...d.fortuneList[id],
		date: getTime(new Date(ts), "MM/DD")
	}));
	const high = Math.max(0, ...records.map((r) => r.stars));
	const name = d.name || "我的运势";
	const x = (i) => 36 + (i + .5) * 382 / records.length;
	const y = (n) => 164 - n * 20;
	return /* @__PURE__ */ React.createElement(CardPage, {
		banner: true,
		scene: "sky",
		title: "历史运势",
		meta: `最近 ${records.length} 次抽签`,
		footer: "仅统计有抽签记录的日期"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-row" }, /* @__PURE__ */ React.createElement(Avatar, {
		src: d.avator,
		name,
		size: 52
	}), /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, /* @__PURE__ */ React.createElement("b", null, name), /* @__PURE__ */ React.createElement("div", {
		className: "cc-accent",
		style: { fontSize: 20 }
	}, d.luckyStar)), /* @__PURE__ */ React.createElement("b", { className: "cc-score" }, d.fortuneSummary)), /* @__PURE__ */ React.createElement(Section, {
		title: "星运轨迹",
		extra: records.length > 0 && `最高 ${high} 星 · 最低 ${Math.min(...records.map((r) => r.stars))} 星`
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel" }, records.length ? /* @__PURE__ */ React.createElement("svg", {
		viewBox: "0 0 440 205",
		style: {
			width: "100%",
			display: "block",
			fontSize: 13
		}
	}, /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", {
		id: "trend",
		x2: "0",
		y2: "1"
	}, /* @__PURE__ */ React.createElement("stop", {
		stopColor: "var(--accent)",
		stopOpacity: ".22"
	}), /* @__PURE__ */ React.createElement("stop", {
		offset: "1",
		stopColor: "var(--accent)",
		stopOpacity: ".02"
	}))), [
		0,
		2,
		4,
		6,
		7
	].map((n) => /* @__PURE__ */ React.createElement("g", { key: n }, /* @__PURE__ */ React.createElement("path", {
		d: `M30 ${y(n)}H429`,
		stroke: "var(--line)",
		strokeDasharray: "4 4"
	}), /* @__PURE__ */ React.createElement("text", {
		x: "10",
		y: y(n) + 5,
		fill: "var(--muted)"
	}, n))), /* @__PURE__ */ React.createElement("path", {
		d: `M${x(0)} 164 ${records.map((r, i) => "L" + x(i) + " " + y(r.stars)).join(" ")} L${x(records.length - 1)} 164Z`,
		fill: "url(#trend)"
	}), /* @__PURE__ */ React.createElement("polyline", {
		points: records.map((r, i) => x(i) + "," + y(r.stars)).join(" "),
		fill: "none",
		stroke: "var(--accent)",
		strokeWidth: "3",
		strokeLinejoin: "round"
	}), records.map((r, i) => /* @__PURE__ */ React.createElement("g", {
		key: i,
		textAnchor: "middle"
	}, /* @__PURE__ */ React.createElement("circle", {
		cx: x(i),
		cy: y(r.stars),
		r: 6,
		fill: r.stars === high ? "#ffae34" : "var(--accent)",
		stroke: "var(--paper)",
		strokeWidth: "2"
	}), /* @__PURE__ */ React.createElement("text", {
		fill: "var(--ink)",
		fontWeight: "700",
		x: x(i),
		y: y(r.stars) - 11
	}, r.stars), /* @__PURE__ */ React.createElement("text", {
		fill: "var(--muted)",
		x: x(i),
		y: "190"
	}, r.date)))) : "暂时没有抽签记录")), /* @__PURE__ */ React.createElement(Section, {
		title: "抽签记录",
		extra: "最近一次在前"
	}, /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-list cc-history" }, records.reverse().map((r, i) => /* @__PURE__ */ React.createElement("div", {
		className: "cc-row cc-line",
		style: { paddingBlock: 7 },
		key: i
	}, /* @__PURE__ */ React.createElement("small", null, r.date), /* @__PURE__ */ React.createElement("b", { className: "cc-text" }, r.summary), /* @__PURE__ */ React.createElement("span", { className: "cc-accent" }, "★".repeat(r.stars), "☆".repeat(7 - r.stars)))))));
}

export { LuckHistory as default };