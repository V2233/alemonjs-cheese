import { pageButtons } from "../../infrastructure/platform/buttonLayout.js";
import { chatRankSize, rankPage, rankText } from "../../shared/ranking.js";
import { useErrorContext } from "../../infrastructure/platform/error.js";
import { getGlobalEventStore, useEventStore } from "../../infrastructure/state/eventStore.js";
import "../../infrastructure/platform/send.js";
import { Pictures } from "../../infrastructure/render/index.js";
import { sleep } from "../../shared/utils/index.js";
import config_default from "../../app/config.js";
import { betterFortunes, changeTodayLuck, drawLuck } from "../../features/luck/service.js";
import { resolveMaterial } from "../../infrastructure/materials/index.js";
import { sendAtImage, sendAtText, sendCard } from "../../infrastructure/platform/cardReply.js";
import "../../infrastructure/state/index.js";
import { ensureUser, getGroupRank, getUser, resetAllTested } from "../../features/luck/store.js";
import { fortuneList, lots } from "../../features/luck/rules.js";
import LuckHandler from "../../features/luck/handler.js";
import { readFileSync } from "fs";
import { ResultCode, useEvent, useMention } from "alemonjs";

// src/response/luck/res.ts
/**
* 今日运势改命版（SQLite 版）
*/
const gifts = [[
	"祝福@",
	"祝福",
	"input"
], [
	"诅咒@",
	"诅咒",
	"input"
]];
const overview = [["今日运势", "今日运势"], ["财富榜", "运势财富榜"]];
var res_default = async () => {
	const [event, next] = useEvent({ selects: ["message.create", "private.message.create"] });
	if (!event.match.selects) {
		next();
		return;
	}
	await useErrorContext(async () => {
		if (event.current.IsPrivate) {
			await sendAtText("请在群聊发送！", { buttons: [[["运势帮助", "/奶酪帮助 运势"]]] });
			return;
		}
		if (/^(\/|#)?刷新运势$/.test(event.current.MessageText) && event.current.IsMaster) {
			resetAllTested();
			await sendAtText("刷新成功！", { buttons: [overview] });
			next();
			return;
		}
		if (/^(\/|#)?运势财富榜(.*)/.test(event.current.MessageText)) {
			if (!event.current.GuildId) {
				await sendAtText("仅在群聊可用！", { buttons: [[["运势帮助", "/奶酪帮助 运势"]]] });
				return;
			}
			if (!getGlobalEventStore()) {
				await sendAtText("群成员服务暂不可用，请稍后重试。", { buttons: [[["奶酪帮助", "奶酪帮助"]]] });
				return;
			}
			const members = (await useEventStore().getGroup())?.members || {};
			const groupUserIds = Object.keys(members);
			const groupPlayers = getGroupRank(groupUserIds).map((row) => {
				const user = getUser(row.userId);
				let starCount;
				if (user.isTested) starCount = fortuneList[user.list.at(-1)?.id ?? -1]?.stars || 0;
				else {
					const hisStars = user.list.reduce((prev, cur) => prev + (fortuneList[cur.id]?.stars || 0), 0);
					starCount = user.list.length ? Math.round(hisStars / user.list.length) : 0;
				}
				return {
					avatar: members[row.userId]?.avatar,
					playerId: row.userId,
					debris: user.debris,
					nick: members[row.userId]?.username || row.userId,
					isTested: user.isTested,
					luckyStar: LuckHandler.luckyStar(starCount),
					luckColor: LuckHandler.starsColor(starCount)
				};
			});
			const requested = Number(event.current.MessageText.match(/运势财富榜\s*(\d+)/)?.[1] ?? 0);
			const result = rankPage(groupPlayers, event.current.UserId, requested, 8);
			if ("error" in result) {
				await sendAtText(result.error, { buttons: [[["第一页", "运势财富榜1"], ["我的排名", "运势财富榜"]]] });
				return;
			}
			const data1 = result.data;
			const { currentPage, sliceNum, playerSum, list } = data1;
			await sendCard({
				image: Pictures("luckRank", { data: data1 }),
				fallback: rankText("运势财富榜", currentPage, sliceNum, list.map((r) => `${r.nick || r.playerId} · ${r.debris} 碎片`)),
				buttons: [pageButtons("运势财富榜", currentPage, Math.ceil(playerSum / sliceNum)), [["今日运势", "今日运势"], ["历史运势", "历史运势"]]]
			});
			return;
		}
		const [mention] = useMention(event.current);
		const botSelf = await mention.findOne({ IsBot: false });
		const atUser = botSelf.code == ResultCode.Ok ? botSelf.data : null;
		const strUser = atUser?.UserId || event.current.UserId;
		const cfg = config_default.getConfig("theme");
		const bgUrl = cfg.bgurl;
		const user = ensureUser(strUser);
		const luckHandler = new LuckHandler(strUser);
		if (/^(\/|#)?(今日运势|运气|祝福|诅咒|逆天改命)$/.test(event.current.MessageText)) {
			const reroll = /逆天改命/.test(event.current.MessageText);
			let luckList = fortuneList;
			const last = user.list.at(-1);
			if (reroll && (!user.isTested || !last)) {
				await sendAtText("请先发送 /今日运势 抽取今天的签，再尝试改命。", { buttons: [overview] });
				return;
			}
			if (last && !fortuneList[last.id] && user.isTested && !/祝福|诅咒/.test(event.current.MessageText)) {
				await sendAtText("最近一次签号已失效，请联系机器人主人检查运势数据。", { buttons: [overview] });
				return;
			}
			if (reroll) {
				if (atUser) {
					await sendAtText("哼~你还想帮别人改命？", { buttons: [[[
						"逆天改命",
						"逆天改命",
						"input"
					]]] });
					return;
				}
				if (fortuneList[user.list.at(-1).id].stars >= 7) {
					await sendAtText("已经是 7 星运气王啦，无需改命。\n可以试试以下指令\n/祝福@群友\n/诅咒@群友", { buttons: [gifts] });
					return;
				}
				if (user.debris < 7) {
					await sendAtText(`改命需要 7 个命运碎片。\n当前有 ${user.debris} 个，还差 ${7 - user.debris} 个。`, { buttons: [overview] });
					return;
				}
				luckList = betterFortunes(fortuneList[user.list.at(-1).id].stars);
				user.debris -= 7;
			}
			const effect = event.current.MessageText.includes("祝福") ? "祝福" : event.current.MessageText.includes("诅咒") ? "诅咒" : null;
			const actor = effect || atUser ? ensureUser(event.current.UserId) : user;
			if (effect) {
				const self = actor;
				if (!(effect === "祝福" ? self.blessNums : self.curseNums)) {
					await sendAtText(effect === "祝福" ? "祝福剩余 0 次。\n抽到 7 星可获得祝福机会。" : "诅咒剩余 0 次。\n抽到 0 星或 7 星可获得诅咒机会。", { buttons: [overview] });
					return;
				}
				if (!atUser || !changeTodayLuck(self, user, effect)) {
					const tip = !atUser ? `你要${effect}谁啊笨蛋！` : atUser.UserId === self.userId ? effect === "祝福" ? "不能祝福自己哦~" : "您确定要诅咒自己吗？" : `对方今天没测过运势，您${effect}不了捏~`;
					await sendAtText(tip, { buttons: [gifts, overview] });
					return;
				}
			}
			const { luck, addDebris } = drawLuck(user, luckList, reroll);
			const fortuneSummary = luck.summary;
			const starCount = luck.stars;
			const signText = luck.sign;
			const unSignText = luck.unsign;
			const luckyData = luckHandler.luckySummary(starCount, lots);
			const starcolor = luckHandler.starsColor(starCount);
			const avator = (atUser ? atUser.UserAvatar : event.current.UserAvatar) || "";
			const fortuneData = {
				fortuneSummary,
				luckyStar: luckHandler.luckyStar(starCount),
				signText,
				unSignText,
				starcolor,
				starCount,
				avator,
				bgUrl
			};
			const lines = [];
			if (reroll) {
				lines.push("改命成功！", `消耗 7 个碎片，补回 ${addDebris} 个。`);
				if (starCount !== 7 && cfg.luck_animation !== false) {
					const animation = resolveMaterial("luck", luckyData.luckyCharm + ".gif");
					if (animation) try {
						await sendAtImage(readFileSync(animation), { buttons: [[["运势帮助", "/奶酪帮助 运势"]]] });
						const delay = Number(cfg.luck_animation_seconds ?? 3);
						await sleep((Number.isFinite(delay) ? Math.max(0, Math.min(delay, 60)) : 3) * 1e3);
					} catch {
						logger.warn("[cheese] 运势动画不可用，继续发送结果");
					}
				}
			}
			if (!effect && !atUser && (reroll || !user.isTested)) {
				if (starCount === 7) lines.push("获得祝福和诅咒机会，各 1 次。");
				else if (starCount === 0) lines.push("获得 1 次诅咒机会。");
				else if (!reroll) lines.push(`获得 ${addDebris} 个命运碎片！`);
			}
			const mixText = lines.join("\n");
			const actions = [];
			if (actor.blessNums > 0) actions.push(gifts[0]);
			if (actor.curseNums > 0) actions.push(gifts[1]);
			if (!atUser && user.debris >= 7 && starCount < 7) actions.push([
				"逆天改命",
				"/逆天改命",
				"input"
			]);
			if (atUser) actions.push(overview[0]);
			const data = {
				...fortuneData,
				name: (atUser || event.current).UserName || strUser,
				debris: user.debris,
				luckData: luckyData
			};
			await sendCard({
				image: Pictures("todayLuck", { data }),
				caption: mixText,
				md: effect && atUser ? (md) => md.addText(effect === "祝福" ? "你将好运送给了 " : "你向 ").addMention(atUser.UserId).addText((effect === "诅咒" ? " 送出了诅咒。" : "。") + `\n剩余${effect}次数：${effect === "祝福" ? actor.blessNums : actor.curseNums}`) : void 0,
				fallback: [
					`${fortuneSummary}  ${fortuneData.luckyStar}`,
					signText,
					unSignText,
					mixText,
					`碎片余额：${user.debris} 个`
				].filter(Boolean).join("\n\n") + (effect ? "\n" : ""),
				buttons: [[["历史运势", "/历史运势"], ["财富榜", "/运势财富榜"]], actions]
			});
		}
		if (/历史运势/.test(event.current.MessageText)) {
			if (!user.list.length) {
				await sendAtText("还没有运势记录。\n发送 /今日运势 抽一签吧！", { buttons: [overview] });
				return;
			}
			const records = user.list.filter(({ id }) => fortuneList[id]).slice(-7);
			if (!records.length) {
				await sendAtText("暂无有效签运记录，请联系机器人主人检查运势数据。", { buttons: [overview] });
				return;
			}
			const hisStars = records.reduce((acc, item) => acc + fortuneList[item.id].stars, 0);
			const starCount = Math.round(hisStars / records.length);
			const starcolor = luckHandler.starsColor(starCount);
			const fortuneSummary = "平均等级：" + luckHandler.luckySummary(starCount, lots).fortuneSummary;
			const fortuneData = {
				fortuneSummary,
				luckyStar: luckHandler.luckyStar(starCount),
				starCount,
				starcolor,
				avator: (atUser ? atUser.UserAvatar : event.current.UserAvatar) || "",
				bgUrl
			};
			await sendCard({
				image: Pictures("luckHistory", { data: {
					...fortuneData,
					name: (atUser || event.current).UserName || strUser,
					playerData: records,
					fortuneList
				} }),
				fallback: [fortuneSummary, ...records.map((r) => luckHandler.luckyStar(fortuneList[r.id].stars))].join("\n"),
				buttons: [overview]
			});
			return;
		}
	});
};

export { res_default as default };