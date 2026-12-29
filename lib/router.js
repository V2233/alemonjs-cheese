import { Router } from "alemonjs";

// src/router.ts
const router = Router.create();
const events = ["message.create", "private.message.create"];
router.res({ events: [...events] }, () => import("./response/help/res.js"));
router.res({
	events: [...events],
	regular: /^(\/|#)?(今日运势|运气|祝福|诅咒|逆天改命|刷新运势|历史运势|运势财富榜(.*))$/
}, () => import("./response/luck/res.js"));
router.res({
	events: [...events],
	regular: /头像合成帮助|搜索图片|获取图片(.*)|混合模式(.*)|合成头像(.*)/
}, () => import("./response/uni_emotions/res.js"));
router.res({
	events: [...events],
	regular: /^(\/|#)?(md|mm)/
}, () => import("./response/markdown/res.js"));
router.res({
	events: [...events],
	regular: /^(\/|#)?((娶|嫁)群友|闹离婚|确认离婚|强(娶|嫁)|我对象呢|抢群友|亲密排行|(老婆|老公)(亲亲|羞羞|打你|做饭|买买))/
}, () => import("./response/marry/res.js"));
router.res({
	events: [...events],
	regular: /看图识梗|^结束$|懂王排行|识梗难度设置(.*)|^\d+$/
}, () => import("./response/meme/res.js"));
router.res({
	events: [...events],
	regular: /奶酪设置/
}, () => import("./response/setting/res.js"));
var router_default = router.define;

export { router_default as default };