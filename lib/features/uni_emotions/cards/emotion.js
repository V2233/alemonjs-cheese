import _lvy_styles_175b8089a944796370731eed_default from "../../../_virtual/_lvy-styles_175b8089a944796370731eed.js";
import _lvy_styles_823a040e3524caf66773f65b_default from "../../../_virtual/_lvy-styles_823a040e3524caf66773f65b.js";
import { CardPage, Section } from "../../../shared/components/CardPage.js";
import { Template } from "../../../shared/components/common.js";
import React from "react";

// src/features/uni_emotions/cards/emotion.tsx
/**
* 宽高
* @param param0
* @returns
*/
function MakeEmo({ data, theme }) {
	return /* @__PURE__ */ React.createElement(Template, {
		styleSheet: [_lvy_styles_823a040e3524caf66773f65b_default, _lvy_styles_175b8089a944796370731eed_default],
		theme
	}, /* @__PURE__ */ React.createElement("div", { style: {
		height: "530px",
		width: "100%"
	} }, /* @__PURE__ */ React.createElement("div", {
		className: "mask1",
		style: {
			backgroundImage: `url(${encodeURI(data.originUrl)})`,
			maskImage: `url(${data.maskUrl})`,
			WebkitMaskImage: `url(${data.maskUrl})`
		}
	}), /* @__PURE__ */ React.createElement("img", {
		className: "mask2",
		src: data.maskUrl,
		style: { mixBlendMode: data.mixBlendMode }
	})));
}
function EmoList({ data }) {
	return /* @__PURE__ */ React.createElement(CardPage, {
		title: "头像合成",
		scene: "tools",
		meta: "点序号预览，或发送「合成头像0」",
		footer: "合成时可 @群友"
	}, /* @__PURE__ */ React.createElement(Section, {
		title: "背景素材",
		extra: "第 " + (data.pageNo + 1) + " 页"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-grid",
		style: { gridTemplateColumns: "repeat(3,minmax(0,1fr))" }
	}, data.list.map((pic) => /* @__PURE__ */ React.createElement("div", {
		key: pic.id,
		className: "cc-tile cc-center",
		style: { padding: 10 }
	}, /* @__PURE__ */ React.createElement("img", {
		src: pic.url,
		style: {
			width: "100%",
			aspectRatio: "1",
			objectFit: "contain",
			display: "block",
			marginBottom: 6
		}
	}), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, "ID ", pic.id))))));
}

export { EmoList, MakeEmo };