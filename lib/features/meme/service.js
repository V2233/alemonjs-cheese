import { available, resolveMaterial } from "../../infrastructure/materials/index.js";
import { pluginInfo } from "../../package.js";
import { db, ensureGroup, getGroup, getPlayer, saveGroup, savePlayer, updateGroupField } from "./store.js";
import config_default from "../../app/config.js";
import { readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { randomUUID } from "node:crypto";

// src/features/meme/service.ts
const gengList = JSON.parse(readFileSync(join(pluginInfo.PUBLIC_PATH, "apps", "geng", "geng.json"), "utf8")) || [];
const timeoutCache = Object.create(null);
const intervalCache = Object.create(null);
const rounds = /* @__PURE__ */ new Map();
const currentRound = (id) => rounds.get(id);
const degreesAtStart = /* @__PURE__ */ new Map();
function questionDegree(id) {
	return degreesAtStart.get(id);
}
const questionTs = Object.create(null);
const qsDegree = (degree) => {
	switch (degree) {
		case 4: return "简单";
		case 6: return "一般";
		case 8: return "困难";
		case 12: return "地狱";
		default: return "一般";
	}
};
const isInGame = (guildId) => {
	if (!degreesAtStart.has(guildId)) return false;
	const g = getGroup(guildId);
	return !!g && (g.status === "questioning" || g.status === "answered");
};
function shuffle(array) {
	for (let i = array.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[array[i], array[j]] = [array[j], array[i]];
	}
	return array;
}
function getRandomElements(array, num) {
	return shuffle(array.slice()).slice(0, num);
}
function clearTimers(id) {
	clearTimeout(timeoutCache[id]);
	clearTimeout(intervalCache[id]);
	delete timeoutCache[id];
	delete intervalCache[id];
	delete questionTs[id];
	degreesAtStart.delete(id);
	rounds.delete(id);
}
function disposeGames() {
	for (const id of /* @__PURE__ */ new Set([...degreesAtStart.keys(), ...Object.keys(intervalCache)])) clearTimers(id);
}
function groupFor(id) {
	return ensureGroup(id, {
		degree: 6,
		cd: config_default.getConfig("meme").timeout
	});
}
const degrees = {
	简单: 4,
	一般: 6,
	困难: 8,
	地狱: 12
};
function setDifficulty(id, level) {
	if (!Object.hasOwn(degrees, level)) throw new Error("无效难度");
	groupFor(id);
	updateGroupField(id, "degree", degrees[level]);
}
function startQuestion(id, onTimeout) {
	const group = groupFor(id);
	const names = shuffle(available("meme"));
	let QsPic;
	let index = -1;
	for (const name of names) {
		index = Number(name.slice(0, -4));
		if (!gengList[index]) continue;
		QsPic = resolveMaterial("meme", name);
		if (QsPic) break;
	}
	if (!QsPic) throw new Error("暂无可用题图，请机器人主人发送「/奶酪修复素材 识梗」。");
	const correct = gengList[index];
	const mixedAns = shuffle([...getRandomElements(gengList.filter((item) => item.title !== correct.title), group.degree - 1), correct]);
	const next = {
		...group,
		status: "questioning",
		id: index,
		ans: mixedAns.indexOf(correct)
	};
	saveGroup(id, next);
	clearTimers(id);
	const round = randomUUID();
	rounds.set(id, round);
	degreesAtStart.set(id, group.degree);
	questionTs[id] = Date.now();
	timeoutCache[id] = setTimeout(() => {
		clearTimers(id);
		if (getGroup(id)?.status !== "questioning") return;
		updateGroupField(id, "status", "idle");
		onTimeout?.(group.degree);
	}, group.cd * 1e3);
	timeoutCache[id].unref();
	return {
		round,
		group: next,
		mixedAns,
		imageUrl: relative(pluginInfo.PUBLIC_PATH, QsPic).split(sep).join("/"),
		QsPic
	};
}
const questionPoints = (degree) => ({
	4: 1,
	6: 2,
	8: 3,
	12: 4
})[degree] ?? 2;
function submitAnswer(id, userId, answer) {
	const degree = questionDegree(id);
	if (!degree) return null;
	const group = getGroup(id);
	if (!group || group.status !== "questioning" || !Number.isInteger(answer) || answer < 0 || answer >= degree) return null;
	const points = questionPoints(degree);
	const correct = group.ans === answer;
	const score = (getPlayer(id, userId)?.score ?? 0) + (correct ? points : 0);
	db.transaction(() => {
		updateGroupField(id, "status", "answered");
		savePlayer(id, userId, score);
	})();
	clearTimeout(timeoutCache[id]);
	delete timeoutCache[id];
	return {
		correct,
		score,
		points,
		answer: group.ans,
		item: gengList[group.id]
	};
}

export { clearTimers, currentRound, disposeGames, gengList, intervalCache, isInGame, qsDegree, questionDegree, questionPoints, questionTs, setDifficulty, startQuestion, submitAnswer };