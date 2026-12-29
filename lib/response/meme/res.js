import { rankPage } from "../../shared/ranking.js";
import { useErrorContext, useErrorHandler } from "../../infrastructure/platform/error.js";
import { sendAtImage, sendAtText } from "../../infrastructure/platform/send.js";
import { useEventStore } from "../../infrastructure/state/eventStore.js";
import { Pictures } from "../../infrastructure/render/index.js";
import "../../infrastructure/state/index.js";
import config_default from "../../app/config.js";
import { ensureGroup, getGroup, getGroupScoreRank, updateGroupField } from "../../features/meme/store.js";
import { clearTimers, intervalCache, isInGame, qsDegree, questionDegree, questionTs, setDifficulty, startQuestion, submitAnswer } from "../../features/meme/service.js";
import { readFileSync } from "fs";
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
		if (/^(?:结束|\d+)$/.test(event.current.MessageText) && (!event.current.GuildId || !isInGame(event.current.GuildId))) return next();
		if (!event.current.GuildId) {
			await sendAtText("仅支持群聊~");
			next();
			return;
		}
		const inGame = isInGame(event.current.GuildId);
		const cfg = config_default.getConfig("meme");
		ensureGroup(event.current.GuildId, {
			degree: 6,
			cd: cfg.timeout
		});
		const groupData = () => getGroup(event.current.GuildId);
		const clearTimers$1 = () => clearTimers(event.current.GuildId);
		const sendQs = async () => {
			const question = startQuestion(event.current.GuildId, () => {
				sendAtText(`已超时结束，请重新发起【看图识梗】！\n`, {
					md: (fmd) => fmd.addText(`当前难度等级${qsDegree(groupData().degree)}\n`).addButton("简单", { data: "识梗难度设置简单" }).addText(" | ").addButton("一般", { data: "识梗难度设置一般" }).addText(" | ").addButton("困难", { data: "识梗难度设置困难" }).addText(" | ").addButton("地狱", { data: "识梗难度设置地狱" }).addNewline().addText(`(答对分别加 1 | 2 | 3 | 4 分)`),
					btns: (fbg) => fbg.addRow().addButton("看图识梗", "看图识梗").addButton("懂王排行", "懂王排行")
				}).catch?.(useErrorHandler);
			});
			const data = {
				url: question.QsPic,
				choices: question.mixedAns,
				tip: `你认为这个梗是（回答序号）`
			};
			if (!config_default.getConfig("meme")?.merge_img) await sendAtImage(readFileSync(data.url), { md: (fmd) => {
				fmd.addBold(data.tip).addNewline();
				data.choices.forEach((item, index) => {
					fmd.addBold(`【${index}】`).addButton(item.title, { data: `${index}` }).addNewline();
				});
				fmd.addDivider().addText(`${groupData().cd} 秒后自动超时结束...`);
				return fmd;
			} });
			else {
				const img = await Pictures("memeQs", { data });
				if (typeof img != "boolean") await sendAtImage(img);
				else await sendAtText("图片加载失败");
			}
		};
		if (/看图识梗/.test(event.current.MessageText)) {
			await sendQs();
			return;
		}
		if (/懂王排行/.test(event.current.MessageText)) {
			const members = (await useEventStore().getGroup())?.members || {};
			const rankList = getGroupScoreRank(event.current.GuildId).map((row) => ({
				avatar: members[row.userId]?.avatar,
				playerId: row.userId,
				score: row.score,
				nick: members[row.userId]?.username
			}));
			const requested = Number(event.current.MessageText.match(/懂王排行\s*(\d+)/)?.[1] ?? 0);
			const result = rankPage(rankList, event.current.UserId, requested);
			if ("error" in result) {
				await sendAtText(result.error);
				return;
			}
			const data1 = result.data;
			const img = await Pictures("memeRank", { data: data1 });
			if (typeof img != "boolean") await sendAtImage(img);
			else await sendAtText("图片加载失败");
			return;
		}
		if (/识梗难度设置(简单|一般|困难|地狱)/.test(event.current.MessageText)) {
			const level = event.current.MessageText.match(/识梗难度设置(简单|一般|困难|地狱)/)[1];
			setDifficulty(event.current.GuildId, level);
			await sendAtText("已将识梗难度设置为 " + level);
			return;
		}
		if (inGame) {
			if (/结束/.test(event.current.MessageText)) {
				clearTimers$1();
				updateGroupField(event.current.GuildId, "status", "idle");
				await sendAtText("已结束本次竞答！");
				return;
			}
			const playerAns = event.current.MessageText;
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
					await sendAtText(`回答无效哦~请回复答案对应序号！\n发送【结束】可取消本次答题~\npass: 将在 ${leftCD} 秒后自动结束！`);
				} else await sendAtText("已经被抢答了哦，请等待下一题生成~");
				return;
			}
			const result = submitAnswer(event.current.GuildId, event.current.UserId, answerNumber);
			if (!result) {
				await sendAtText("已经被抢答了哦，请等待下一题生成~");
				return;
			}
			if (result.correct) {
				const rightTip = `恭喜答对！获得【${result.points}】分奖励！\n您当前分数为：${result.score} !\n`;
				if (!config_default.getConfig("meme")?.merge_img) await sendAtText(rightTip, { md: (fmd) => fmd.addText(cfg.interval + " 秒后将自动发送下一题...") });
				else {
					const img = await Pictures("memeQs", { data: {
						avatar: event.current.UserAvatar || "",
						url: result.item.pic,
						tip: rightTip
					} });
					if (typeof img != "boolean") await sendAtImage(img);
					else await sendAtText("图片加载失败");
				}
			} else {
				const errorTip = `不对呢~正确答案是\n【${result.answer}】(${result.item?.title})!\n恭喜错失 ${result.points} 分奖励！\n嘤嘤嘤~您当前分数为：${result.score} \n`;
				if (!config_default.getConfig("meme")?.merge_img) await sendAtText(errorTip, { md: (fmd) => fmd.addText(cfg.interval + " 秒后将自动发送下一题...") });
				else {
					const img = await Pictures("memeQs", { data: {
						avatar: event.current.UserAvatar || "",
						url: result.item.pic,
						tip: errorTip
					} });
					if (typeof img != "boolean") await sendAtImage(img);
					else await sendAtText("图片加载失败");
				}
			}
			if (intervalCache[event.current.GuildId]) clearTimeout(intervalCache[event.current.GuildId]);
			intervalCache[event.current.GuildId] = setTimeout(() => {
				delete intervalCache[event.current.GuildId];
				if (getGroup(event.current.GuildId)?.status !== "answered") return;
				sendQs().catch(useErrorHandler);
			}, cfg.interval * 1e3);
			return;
		} else next();
	});
};

export { res_default as default };