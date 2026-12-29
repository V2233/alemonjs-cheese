import _lvy_styles_e9d411b65eac5bdb3e4e991f_default from "../../../_virtual/_lvy-styles_e9d411b65eac5bdb3e4e991f.js";
import _lvy_styles_c3c93f4b6151ce8e5a4abbfd_default from "../../../_virtual/_lvy-styles_c3c93f4b6151ce8e5a4abbfd.js";
import { pluginInfo } from "../../../package.js";
import { Container, DataBox, HeaderBox, Template } from "../../../shared/components/common.js";
import React from "react";

// src/features/marry/cards/lover_rank.tsx
function App({ data, theme }) {
	return /* @__PURE__ */ React.createElement(Template, {
		styleSheet: [_lvy_styles_e9d411b65eac5bdb3e4e991f_default, _lvy_styles_c3c93f4b6151ce8e5a4abbfd_default],
		theme
	}, /* @__PURE__ */ React.createElement(Container, { style: {
		color: "white",
		boxShadow: "0 5px 10px 0 rgb(255 255 255 / 20%)"
	} }, /* @__PURE__ */ React.createElement(HeaderBox, {
		title: "恩爱排行榜",
		description: `Gay, you're so appealing！ 当前共${data.loverSum}对情侣脱单~`,
		style: {
			background: "rgba(0, 0, 0, 0)",
			boxShadow: "0 5px 10px 0 rgb(255 255 255 / 20%)"
		},
		titleStyle: {
			fontFamily: "NZBZ",
			fontSize: "40px",
			fontWeight: 500
		}
	}), /* @__PURE__ */ React.createElement(DataBox, { style: {
		paddingTop: "5px",
		boxShadow: "1px 1px 3px 1px rgb(245 246 251 / 80%)"
	} }, /* @__PURE__ */ React.createElement("div", { className: "list flex-col pl-2.5" }, data.list.map((l, i) => {
		const curUserId = (data.currentPage - 1) * data.sliceNum + i + 1;
		return /* @__PURE__ */ React.createElement("div", {
			className: "lb",
			key: l.spouseA,
			style: data.currentUserId == i ? { backgroundColor: "rgba(67, 243, 249, 0.3)" } : {}
		}, curUserId == 1 && /* @__PURE__ */ React.createElement("img", {
			className: "medal",
			src: `${pluginInfo.PUBLIC_PATH}/apps/medal/金牌.png`
		}), curUserId == 2 && /* @__PURE__ */ React.createElement("img", {
			className: "medal",
			src: `${pluginInfo.PUBLIC_PATH}/apps/medal/银牌.png`
		}), curUserId == 3 && /* @__PURE__ */ React.createElement("img", {
			className: "medal",
			src: `${pluginInfo.PUBLIC_PATH}/apps/medal/铜牌.png`
		}), curUserId > 3 ? `${curUserId}.` : "", l.nickA || "？", /* @__PURE__ */ React.createElement("span", { className: "text-lg" }, "♡("), /* @__PURE__ */ React.createElement("img", { src: l.avatarA ?? `http://q2.qlogo.cn/headimg_dl?dst_uin=${l.spouseA}&spec=5` }), /* @__PURE__ */ React.createElement("span", { className: "text-lg" }, ")人("), /* @__PURE__ */ React.createElement("img", { src: l.avatarB ?? `http://q2.qlogo.cn/headimg_dl?dst_uin=${l.spouseB}&spec=5` }), /* @__PURE__ */ React.createElement("span", { className: "text-lg" }, ")♡"), l.nickB || "？", /* @__PURE__ */ React.createElement("span", { className: "favor ml-auto" }, "亲密值：", l.favor));
	})))));
}

export { App as default };