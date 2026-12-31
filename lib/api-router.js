import config_default from "./app/config.js";
import { saveSettings } from "./features/setting/service.js";
import { bodyParser } from "@koa/bodyparser";
import Router from "@koa/router";

// src/api-router.ts
const router = new Router({ prefix: "/api" });
router.use(bodyParser());
router.get("/config", (ctx) => {
	ctx.body = { data: config_default.description };
});
router.post("/config/set", async (ctx) => {
	try {
		await saveSettings(ctx.request.body);
	} catch {
		ctx.throw(400, "配置项或数据格式错误");
	}
	ctx.body = { data: config_default.description };
});

export { router as default };