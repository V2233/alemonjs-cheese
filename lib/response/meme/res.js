import { answerImage } from "../../infrastructure/materials/cache.js";
import { chatRankSize, rankPage, rankText } from "../../shared/ranking.js";
import { useErrorContext, useErrorHandler } from "../../infrastructure/platform/error.js";
import "../../infrastructure/platform/send.js";
import { getGlobalEventStore, useEventStore } from "../../infrastructure/state/eventStore.js";
import { Pictures } from "../../infrastructure/render/index.js";
import "../../infrastructure/state/index.js";
import config_default from "../../app/config.js";
import { numberButtons, pageButtons } from "../../infrastructure/platform/buttonLayout.js";
import { sendAtText, sendCard } from "../../infrastructure/platform/cardReply.js";
import { ensureGroup, getGroup, getGroupScoreRank, updateGroupField } from "../../features/meme/store.js";
import { clearTimers, currentRound, intervalCache, isInGame, isOpening, qsDegree, questionDegree, questionPoints, questionTs, setDifficulty, startQuestion, submitAnswer } from "../../features/meme/service.js";
import { useEvent } from "alemonjs";

// src/response/meme/res.ts
/**
* 看图识梗（SQLite 版）
*/
var res_default = async () => {
	const [event, next] = useEvent({ selects: ["message.create", "private.message.create"] });
	if (!event.match.selects) {
		next();
		return;
	}
	await useErrorContext(async () => {
		const stopping = /^[#/]?结束$/.test(event.current.MessageText) && !!event.current.GuildId && isOpening(event.current.GuildId);
		if (!stopping && /^[#/]?(?:结束|\d+)$/.test(event.current.MessageText) && (!event.current.GuildId || !isInGame(event.current.GuildId))) return next();
		if (!event.current.GuildId) {
			await sendAtText("仅支持群聊~", { buttons: [[["识梗帮助", "/奶酪帮助 识梗"]]] });
			next();
			return;
		}
		const guild = event.current.GuildId;
		const action = event.current.MessageText.match(/^(?:\/|#)?奶酪(?:答题 (\d+)|结束) @([a-f0-9-]+)$/);
		const progress = [[["懂王排行", "/懂王排行"], ["识梗帮助", "/奶酪帮助 识梗"]]];
		if (action && currentRound(guild) !== action[2]) {
			await sendAtText("该题已结束或已更换，请查看最新题目。", { buttons: progress });
			return;
		}
		const menu = [[["再来一题", "看图识梗"], ["懂王排行", "懂王排行"]], [
			"简单",
			"一般",
			"困难",
			"地狱"
		].map((level) => [
			level,
			"识梗难度设置" + level,
			"input"
		])];
		const inGame = isInGame(event.current.GuildId);
		const cfg = config_default.getConfig("meme");
		ensureGroup(event.current.GuildId, {
			degree: 6,
			cd: cfg.timeout
		});
		const groupData = () => getGroup(event.current.GuildId);
		const clearTimers$1 = () => clearTimers(event.current.GuildId);
		const sendQs = async () => {
			const question = await startQuestion(event.current.GuildId, (degree) => {
				const { group, mixedAns, QsPic } = question;
				const answer = `【${group.ans}】${mixedAns[group.ans].title}`;
				const caption = "时间到！本轮无人作答。";
				sendCard({
					image: Pictures("memeQs", { data: {
						url: QsPic,
						answer,
						level: qsDegree(degree),
						points: questionPoints(degree),
						tip: "",
						timeout: true
					} }),
					caption,
					fallback: `${caption}\n正确答案：${answer}\n本轮难度：${qsDegree(degree)} · 答对 +${questionPoints(degree)} 分`,
					buttons: menu,
					current: () => !currentRound(guild)
				}).catch(useErrorHandler);
			});
			const { round, mixedAns, QsPic, group } = question;
			const hint = `${event.current.Platform === "qq-bot" ? "点击按钮或" : ""}回复序号（如 /0）`;
			const tip = `${qsDegree(group.degree)} · 限时 ${group.cd} 秒\n${hint}`;
			const options = mixedAns.map((item, i) => `【${i}】${item.title}`).join("\n");
			const merged = cfg.merge_img;
			const current = () => currentRound(guild) === round && groupData().status === "questioning";
			const image = merged ? await Pictures("memeQs", { data: {
				url: QsPic,
				choices: mixedAns,
				tip,
				seconds: group.cd,
				level: qsDegree(group.degree),
				points: questionPoints(group.degree)
			} }).catch(() => null) : null;
			if (!current()) return;
			await sendCard({
				image: image || question.bytes,
				caption: image ? void 0 : tip + "\n\n" + options,
				plainHint: "/结束 | /懂王排行",
				fallback: "题图加载失败。\n发送 /看图识梗 可重新出题。\n\n" + options,
				buttons: [...numberButtons(mixedAns.length, (i) => `/奶酪答题 ${i} @${round}`), [["结束", "/奶酪结束 @" + round], ["懂王排行", "懂王排行"]]],
				current
			});
		};
		if (/看图识梗/.test(event.current.MessageText)) {
			await sendQs();
			return;
		}
		if (/懂王排行/.test(event.current.MessageText)) {
			const members = (getGlobalEventStore() ? await useEventStore().getGroup() : void 0)?.members || {};
			const rankList = getGroupScoreRank(event.current.GuildId).map((row) => ({
				avatar: members[row.userId]?.avatar,
				playerId: row.userId,
				score: row.score,
				nick: members[row.userId]?.username || row.userId
			}));
			const requested = Number(event.current.MessageText.match(/懂王排行\s*(\d+)/)?.[1] ?? 0);
			const result = rankPage(rankList, event.current.UserId, requested, 8);
			if ("error" in result) {
				await sendAtText(result.error, { buttons: [[["第一页", "懂王排行1"], ["我的排名", "懂王排行"]]] });
				return;
			}
			const data1 = result.data;
			const { currentPage, sliceNum, playerSum, list } = data1;
			await sendCard({
				image: Pictures("memeRank", { data: data1 }),
				fallback: rankText("懂王排行", currentPage, sliceNum, list.map((r) => (r.nick || r.playerId) + " · " + r.score + " 分")),
				buttons: [pageButtons("懂王排行", currentPage, Math.ceil(playerSum / sliceNum)), [["看图识梗", "看图识梗"], ["帮助", "奶酪帮助"]]]
			});
			return;
		}
		if (/识梗难度设置(简单|一般|困难|地狱)/.test(event.current.MessageText)) {
			const level = event.current.MessageText.match(/识梗难度设置(简单|一般|困难|地狱)/)[1];
			setDifficulty(event.current.GuildId, level);
			await sendAtText((inGame ? "下一题难度：" : "已将识梗难度设置为 ") + level, { buttons: inGame ? [[["懂王排行", "懂王排行"]]] : menu });
			return;
		}
		if (inGame || stopping) {
			if (/结束/.test(event.current.MessageText)) {
				clearTimers$1();
				updateGroupField(event.current.GuildId, "status", "idle");
				await sendAtText("已结束本次竞答！", { buttons: menu });
				return;
			}
			const playerAns = action?.[1] ?? event.current.MessageText.replace(/^[#/]/, "");
			const ansCount = questionDegree(event.current.GuildId);
			const match = playerAns.match(/^\d+$/);
			let answerNumber = -1;
			let validAnswer = false;
			if (match) {
				answerNumber = parseInt(match[0], 10);
				if (answerNumber >= 0 && answerNumber < ansCount) validAnswer = true;
			}
			if (!validAnswer) {
				if (groupData().status === "questioning") {
					const now = Date.now();
					const leftCD = Math.ceil(groupData().cd - (now - questionTs[event.current.GuildId]) / 1e3);
					const round = currentRound(guild);
					await sendAtText(`序号无效，请回复 0 到 ${ansCount - 1}。\n剩余时间：${leftCD} 秒\n发送 /结束 可停止答题。`, { buttons: round ? [...numberButtons(ansCount, (i) => `/奶酪答题 ${i} @${round}`), [["结束", "/奶酪结束 @" + round]]] : progress });
				} else await sendAtText("已经被抢答了哦，请等待下一题生成~", { buttons: progress });
				return;
			}
			const result = submitAnswer(event.current.GuildId, event.current.UserId, answerNumber);
			if (!result) {
				await sendAtText("已经被抢答了哦，请等待下一题生成~", { buttons: progress });
				return;
			}
			const round = currentRound(guild);
			const tip = (result.correct ? `答对啦！本轮 +${result.points} 分\n当前积分：${result.score} 分` : `答错啦！正确答案是【${result.answer}】${result.item.title}。`) + `\n${cfg.interval} 秒后下一题。`;
			const current = () => currentRound(guild) === round;
			try {
				await sendCard({
					image: cfg.merge_result ?? cfg.merge_img ? Pictures("memeQs", { data: {
						avatar: event.current.UserAvatar || "",
						name: event.current.UserName || event.current.UserId,
						correct: result.correct,
						answer: `【${result.answer}】${result.item.title}`,
						score: result.score,
						points: result.points,
						interval: cfg.interval,
						url: await answerImage(result.item.pic, result.item.id),
						tip
					} }) : void 0,
					plainHint: "/结束 | /懂王排行",
					fallback: tip,
					buttons: [[["结束", "/奶酪结束 @" + round], ["懂王排行", "懂王排行"]]],
					current
				});
			} finally {
				if (current()) {
					if (intervalCache[event.current.GuildId]) clearTimeout(intervalCache[event.current.GuildId]);
					intervalCache[event.current.GuildId] = setTimeout(() => {
						delete intervalCache[event.current.GuildId];
						if (!current() || isOpening(guild) || getGroup(guild)?.status !== "answered") return;
						sendQs().catch(useErrorHandler);
					}, cfg.interval * 1e3);
				}
			}
			return;
		} else next();
	});
};

export { res_default as default };