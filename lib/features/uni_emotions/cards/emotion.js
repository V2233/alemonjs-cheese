import _lvy_styles_52c5054d75b2fc45ae034d26_default from "../../../_virtual/_lvy-styles_52c5054d75b2fc45ae034d26.js";
import _lvy_styles_8c3ded6534e3a77eae9e2bf8_default from "../../../_virtual/_lvy-styles_8c3ded6534e3a77eae9e2bf8.js";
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
		styleSheet: [_lvy_styles_8c3ded6534e3a77eae9e2bf8_default, _lvy_styles_52c5054d75b2fc45ae034d26_default],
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
		meta: "点序号预览，或发送「/合成头像0」",
		footer: "合成时可 @群友"
	}, /* @__PURE__ */ React.createElement(Section, {
		title: "背景素材",
		extra: "第 " + (data.pageNo + 1) + " 页"
	}, /* @__PURE__ */ React.createElement("div", {
		className: "cc-grid",
		style: { gridTemplateColumns: "repeat(4,minmax(0,1fr))" }
	}, data.list.map((pic) => /* @__PURE__ */ React.createElement("div", {
		key: pic.id,
		className: "cc-tile cc-center",
		style: { padding: 6 }
	}, /* @__PURE__ */ React.createElement("img", {
		src: pic.url,
		style: {
			width: "100%",
			aspectRatio: "1",
			objectFit: "contain",
			display: "block",
			marginBottom: 4,
			background: "repeating-conic-gradient(var(--line) 0 25%,transparent 0 50%) 0/16px 16px",
			borderRadius: 10
		}
	}), /* @__PURE__ */ React.createElement("span", { className: "cc-pill" }, "ID ", pic.id))))));
}

export { EmoList, MakeEmo };