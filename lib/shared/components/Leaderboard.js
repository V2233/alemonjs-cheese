import { Avatar, CardPage, Metrics, Section } from "./CardPage.js";
import React from "react";

// src/shared/components/Leaderboard.tsx
const info = {
	meme: [
		"懂王排行",
		"我的积分",
		"分",
		"本群玩家",
		"回答第一道题，来争夺懂王称号吧"
	],
	love: [
		"亲密排行",
		"亲密值",
		"点",
		"全部伴侣",
		"还没有伴侣上榜，试试「/娶群友」"
	],
	luck: [
		"运势财富榜",
		"我的碎片",
		"个",
		"本群玩家",
		"抽一次今日运势，收集你的第一枚碎片"
	]
};
function Faces({ people, size }) {
	return /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		paddingLeft: people.length === 2 ? 9 : 0
	} }, people.map((p, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			display: "flex",
			marginLeft: people.length === 2 ? -9 : 0
		}
	}, /* @__PURE__ */ React.createElement(Avatar, {
		name: p.name,
		src: p.avatar,
		size
	}))));
}
const names = (r) => r.people.map((p) => p.name).join(" ♡ ");
const value = (r) => r.score.toLocaleString("en-US", { maximumFractionDigits: 2 });
const medals = [
	"#e7a227",
	"#8a9cba",
	"#c47c4d"
];
function Leaderboard({ kind, page: p, pages }) {
	const [title, label, unit, scope, empty] = info[kind];
	const start = (p.currentPage - 1) * p.sliceNum;
	const mine = p.mine ?? p.list[p.currentUserId];
	const myRank = p.myRank ?? (mine ? start + p.currentUserId + 1 : 0);
	const total = p.playerSum ?? p.list.length;
	const podium = kind === "meme" && !start && p.list.length >= 3;
	const top = Math.max(1, ...p.list.map((r) => r.score));
	const skip = podium ? 3 : 0;
	return /* @__PURE__ */ React.createElement(CardPage, {
		banner: kind !== "meme",
		scene: kind === "love" ? "love" : kind === "luck" ? "sky" : "rank",
		title,
		meta: scope + " · 第 " + p.currentPage + " / " + (pages ?? Math.max(1, Math.ceil(total / p.sliceNum))) + " 页",
		footer: kind === "meme" ? "下一题，等你抢答" : kind === "love" ? "每一次互动，都在记录你们的故事" : "每 7 个碎片可用于一次改命"
	}, /* @__PURE__ */ React.createElement(Metrics, { items: [
		[kind === "love" ? "我们的排名" : "我的排名", myRank ? "#" + myRank : "未上榜"],
		[label, mine ? value(mine) : "—"],
		[kind === "love" ? "上榜伴侣" : "上榜人数", total + (kind === "love" ? " 对" : " 人")]
	] }), podium && /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		alignItems: "end",
		gap: 7,
		marginTop: 20
	} }, [
		1,
		0,
		2
	].map((i) => {
		const row = p.list[i];
		return /* @__PURE__ */ React.createElement("div", {
			key: i,
			className: "cc-center cc-text"
		}, /* @__PURE__ */ React.createElement("svg", {
			width: "35",
			height: "24",
			viewBox: "0 0 40 26",
			style: {
				display: "block",
				margin: "0 auto 3px"
			}
		}, /* @__PURE__ */ React.createElement("path", {
			fill: medals[i],
			d: "M3 6 12 12 20 1 28 12 37 6 33 23H7Z"
		}), /* @__PURE__ */ React.createElement("circle", {
			cx: "20",
			cy: "15",
			r: "3",
			fill: "#fff6d8"
		})), /* @__PURE__ */ React.createElement(Avatar, {
			...row.people[0],
			size: i ? 46 : 60,
			src: row.people[0].avatar
		}), /* @__PURE__ */ React.createElement("div", { style: {
			marginTop: 7,
			padding: "10px 4px",
			minHeight: i === 0 ? 115 : i === 1 ? 96 : 84,
			background: "linear-gradient(180deg," + medals[i] + "40,var(--paper))",
			borderRadius: 14,
			borderTop: "3px solid " + medals[i]
		} }, /* @__PURE__ */ React.createElement("b", { className: "cc-ellipsis" }, p.currentUserId === i ? "我 · " : "", names(row)), /* @__PURE__ */ React.createElement("div", { className: "cc-score" }, value(row), " ", /* @__PURE__ */ React.createElement("small", null, unit)), /* @__PURE__ */ React.createElement("small", null, [
			"懂王",
			"先知",
			"大智若愚"
		][i])));
	})), (!podium || p.list.length > skip) && /* @__PURE__ */ React.createElement(Section, {
		title: kind === "love" ? "心动榜单" : kind === "meme" ? "群内积分" : "碎片排行 · 本页对比",
		extra: p.list.length ? `第 ${start + skip + 1}–${start + p.list.length} 名` : ""
	}, !p.list.length ? /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-center" }, empty) : /* @__PURE__ */ React.createElement("div", { className: "cc-panel cc-list cc-ranking" }, p.list.slice(skip).map((row, index) => {
		const i = index + skip;
		const n = start + i;
		const own = p.currentUserId === i;
		return /* @__PURE__ */ React.createElement("div", {
			key: i,
			className: "cc-row cc-line" + (own ? " cc-own" : "")
		}, /* @__PURE__ */ React.createElement("b", {
			className: "cc-bullet",
			style: n < 3 ? {
				color: "white",
				background: medals[n]
			} : void 0
		}, n + 1), kind !== "love" && /* @__PURE__ */ React.createElement(Faces, {
			people: row.people,
			size: 34
		}), /* @__PURE__ */ React.createElement("div", { className: "cc-text" }, kind === "love" ? /* @__PURE__ */ React.createElement("div", { className: "cc-pair" }, row.people.map((person, j) => /* @__PURE__ */ React.createElement(React.Fragment, { key: j }, j === 1 && /* @__PURE__ */ React.createElement("span", { className: "cc-accent" }, "♥"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Avatar, {
			name: person.name,
			src: person.avatar,
			size: 32
		}), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 14 } }, person.name))))) : /* @__PURE__ */ React.createElement("b", null, names(row)), kind === "luck" && /* @__PURE__ */ React.createElement("div", { style: {
			height: 5,
			background: "var(--tint)",
			borderRadius: 6,
			marginTop: 5
		} }, /* @__PURE__ */ React.createElement("div", { style: {
			height: "100%",
			borderRadius: 6,
			width: row.score / top * 100 + "%",
			background: "linear-gradient(90deg,#6d74ee,#5edacd)"
		} })), row.stars && /* @__PURE__ */ React.createElement("div", {
			className: "cc-accent",
			style: { fontSize: 13 }
		}, row.stars)), own && /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, kind === "love" ? "我们" : "我"), /* @__PURE__ */ React.createElement("b", { className: "cc-score" }, kind === "luck" ? "◆ " : "", value(row), " ", /* @__PURE__ */ React.createElement("small", null, unit)));
	}))));
}

export { Leaderboard };