import { lifecycle } from "./app/lifecycle.js";
import { cheeseExpose } from "./expose/index.js";
import router_default from "./router.js";
import router from "./api-router.js";
import { defineChildren } from "alemonjs";

// src/index.ts
var src_default = defineChildren({
	register() {
		return {
			response: router_default,
			koaRouter: router,
			expose: cheeseExpose
		};
	},
	...lifecycle
});

export { cheeseExpose, src_default as default };